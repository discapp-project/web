import { lookup as resolveHost } from "node:dns/promises";
import { isIP, type LookupFunction } from "node:net";
import { request, type RequestOptions } from "node:https";
import { NextResponse } from "next/server";
import { readLimitedBody, RequestBodyTooLargeError } from "../read-limited-body";

export const runtime = "nodejs";
export const maxDuration = 15;

const MAX_HTML_BYTES = 1_000_000;
const MAX_YOUTUBE_HTML_BYTES = 5_000_000;
const MAX_COMPONENT_JSON_CHARS = 16_000;
const MAX_COMPONENT_NODES = 64;
const MAX_REDIRECTS = 2;

function isPublicIpv4(address: string) {
  const [first, second, third] = address.split(".").map(Number);
  if ([first, second, third].some((part) => !Number.isInteger(part))) return false;
  return !(
    first === 0 || first === 10 || first === 127 || first >= 224 ||
    (first === 100 && second >= 64 && second <= 127) ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && (second === 168 || (second === 0 && (third === 0 || third === 2)) || (second === 88 && third === 99))) ||
    (first === 198 && (second === 18 || second === 19)) ||
    (first === 198 && second === 51 && third === 100) ||
    (first === 203 && second === 0 && third === 113)
  );
}

async function validateUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Enter a valid website URL.");
  }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (url.protocol !== "https:" || (url.port && url.port !== "443") || url.username || url.password || !hostname || isIP(hostname) || hostname === "localhost" || /\.(?:localhost|local|internal|onion)$/.test(hostname)) {
    throw new Error("Use an HTTPS URL on port 443 with a public domain name.");
  }

  let addresses: string[];
  try {
    addresses = (await resolveHost(hostname, { all: true, family: 4 })).map(({ address }) => address);
  } catch {
    throw new Error("This website does not resolve to a public IPv4 address.");
  }
  if (!addresses.length || addresses.some((address) => !isPublicIpv4(address))) {
    throw new Error("This website does not resolve to a public IPv4 address.");
  }

  return { url, address: addresses[0] };
}

async function requestHtml(url: URL, address: string) {
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  const maxBytes = ["youtube.com", "youtu.be", "youtube-nocookie.com"].some((domain) => hostname === domain || hostname.endsWith(`.${domain}`))
    ? MAX_YOUTUBE_HTML_BYTES
    : MAX_HTML_BYTES;
  const lookup: LookupFunction = (_hostname, options, callback) => {
    if (options?.all) callback(null, [{ address, family: 4 }]);
    else callback(null, address, 4);
  };

  const options: RequestOptions = {
    hostname: url.hostname,
    port: url.port || 443,
    path: `${url.pathname}${url.search}`,
    method: "GET",
    headers: {
      accept: "text/html,application/xhtml+xml;q=0.9",
      "user-agent": "Discapp-Link-Preview/1.0",
    },
    lookup,
    servername: url.hostname,
  };

  return new Promise<{ status: number; location: string | null; contentType: string; html: string }>((resolve, reject) => {
    const outgoing = request(options, (incoming) => {
      const status = incoming.statusCode ?? 0;
      const location = incoming.headers.location ?? null;
      const contentType = incoming.headers["content-type"] ?? "";
      if ([301, 302, 303, 307, 308].includes(status)) {
        incoming.destroy();
        resolve({ status, location, contentType, html: "" });
        return;
      }
      if (status < 200 || status >= 300) {
        incoming.destroy();
        reject(new Error(`The website returned HTTP ${status}.`));
        return;
      }
      if (!/^(text\/html|application\/xhtml\+xml)(?:;|$)/i.test(contentType)) {
        incoming.destroy();
        reject(new Error("This URL did not return an HTML page."));
        return;
      }
      const contentLength = incoming.headers["content-length"];
      if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maxBytes) {
        incoming.destroy();
        reject(new Error(`The page is larger than the ${maxBytes / 1_000_000} MB preview limit.`));
        return;
      }

      const chunks: Buffer[] = [];
      let totalBytes = 0;
      incoming.on("data", (chunk: Buffer) => {
        totalBytes += chunk.length;
        if (totalBytes > maxBytes) {
          incoming.destroy(new Error(`The page is larger than the ${maxBytes / 1_000_000} MB preview limit.`));
          return;
        }
        chunks.push(chunk);
      });
      incoming.on("end", () => resolve({ status, location, contentType, html: Buffer.concat(chunks).toString("utf8") }));
      incoming.on("error", reject);
    });

    outgoing.setTimeout(5000, () => outgoing.destroy(new Error("The website took too long to respond.")));
    outgoing.on("error", reject);
    outgoing.end();
  });
}

function readAttributes(tag: string) {
  const attributes: Record<string, string> = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return attributes;
}

function decodeHtml(value: string) {
  const namedEntities: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: "\u00a0" };
  return value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (entity, token: string) => {
    if (token[0] !== "#") return namedEntities[token.toLowerCase()] ?? entity;
    const codePoint = token[1].toLowerCase() === "x" ? Number.parseInt(token.slice(2), 16) : Number.parseInt(token.slice(1), 10);
    return Number.isInteger(codePoint) && codePoint > 0 && codePoint <= 0x10ffff && !(codePoint >= 0xd800 && codePoint <= 0xdfff)
      ? String.fromCodePoint(codePoint)
      : entity;
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function sanitizeComponentPayload(payload: unknown, resolveAsset: (url: string | undefined) => string) {
  const root = asRecord(asRecord(payload)?.component);
  if (root?.type !== 17 || !Array.isArray(root.components)) return null;

  let nodeCount = 0;
  const sanitizeNode = (value: unknown, depth: number): Record<string, unknown> | null => {
    if (depth > 6 || nodeCount >= MAX_COMPONENT_NODES) return null;
    const node = asRecord(value);
    if (!node || typeof node.type !== "number") return null;
    nodeCount += 1;

    if (node.type === 10) return { type: 10, content: typeof node.content === "string" ? node.content.slice(0, 4000) : "" };
    if (node.type === 11) {
      const media = asRecord(node.media);
      const url = resolveAsset(typeof media?.url === "string" ? media.url : undefined);
      return url ? { type: 11, media: { url } } : null;
    }
    if (node.type === 12) {
      const items = Array.isArray(node.items) ? node.items.slice(0, 4) : [];
      const safeItems = items.flatMap((item) => {
        const media = asRecord(asRecord(item)?.media);
        const url = resolveAsset(typeof media?.url === "string" ? media.url : undefined);
        return url ? [{ media: { url } }] : [];
      });
      return safeItems.length ? { type: 12, items: safeItems } : null;
    }
    if (node.type === 14) return { type: 14 };
    if (node.type === 9) {
      const children = Array.isArray(node.components) ? node.components.slice(0, 8).map((child) => sanitizeNode(child, depth + 1)).filter((child) => child !== null) : [];
      const accessory = sanitizeNode(node.accessory, depth + 1);
      return { type: 9, components: children, ...(accessory ? { accessory } : {}) };
    }
    if (node.type === 1) {
      const children = Array.isArray(node.components) ? node.components.slice(0, 5).map((child) => sanitizeNode(child, depth + 1)).filter((child) => child?.type === 2) : [];
      return children.length ? { type: 1, components: children } : null;
    }
    if (node.type === 2) {
      const emoji = asRecord(node.emoji);
      const id = typeof emoji?.id === "string" && /^\d{17,20}$/.test(emoji.id) ? emoji.id : "";
      const name = typeof emoji?.name === "string" && /^[A-Za-z0-9_]{2,32}$/.test(emoji.name) ? emoji.name : "";
      return {
        type: 2,
        style: node.style === 5 ? 5 : 1,
        label: typeof node.label === "string" ? node.label.slice(0, 80) : "",
        ...(id && name ? { emoji: { id, name, ...(emoji?.animated === true ? { animated: true } : {}) } } : {}),
      };
    }
    return null;
  };

  const components = root.components.slice(0, 32).map((item) => sanitizeNode(item, 1)).filter((item) => item !== null);
  const accentColor = typeof root.accent_color === "number" && Number.isInteger(root.accent_color) && root.accent_color >= 0 && root.accent_color <= 0xffffff
    ? root.accent_color
    : 0x5865f2;
  return { component: { type: 17, accent_color: accentColor, components } };
}

function extractMetadata(html: string, pageUrl: string) {
  const meta: Record<string, string> = {};
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = readAttributes(match[0]);
    const key = (attributes.property ?? attributes.name ?? "").toLowerCase();
    if (key && attributes.content && !meta[key]) meta[key] = decodeHtml(attributes.content);
  }

  const titleTag = decodeHtml(html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]?.replace(/<[^>]+>/g, "").trim() ?? "");
  const componentScript = html.match(/<script\b(?=[^>]*\bid\s*=\s*["']discord:component-embed["'])[^>]*>([\s\S]*?)<\/script\s*>/i)?.[1];
  const resolveAsset = (value: string | undefined) => {
    if (!value) return "";
    try {
      const resolved = new URL(value, pageUrl);
      const hostname = resolved.hostname.toLowerCase().replace(/\.$/, "");
      if (resolved.protocol !== "https:" || (resolved.port && resolved.port !== "443") || resolved.username || resolved.password || isIP(hostname) || hostname === "localhost" || /\.(?:localhost|local|internal|onion)$/.test(hostname)) return "";
      return resolved.href;
    } catch {
      return "";
    }
  };

  let component: unknown = null;
  if (componentScript && componentScript.length <= MAX_COMPONENT_JSON_CHARS) {
    try {
      component = sanitizeComponentPayload(JSON.parse(componentScript), resolveAsset);
    } catch {
      component = null;
    }
  }

  let themeColor = meta["theme-color"] ?? "#5865f2";
  if (!/^#[\da-f]{3,8}$/i.test(themeColor)) themeColor = "#5865f2";

  return {
    url: pageUrl,
    siteName: meta["og:site_name"] ?? new URL(pageUrl).hostname,
    title: meta["og:title"] ?? meta["twitter:title"] ?? titleTag,
    description: meta["og:description"] ?? meta.description ?? meta["twitter:description"] ?? "",
    image: resolveAsset(meta["og:image:secure_url"] ?? meta["og:image"] ?? meta["twitter:image"]),
    themeColor,
    component,
  };
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Send the URL as JSON." }, { status: 415 });
  }

  let value = "";
  try {
    const body = await readLimitedBody(request, 4096);
    value = String((JSON.parse(body) as { url?: unknown }).url ?? "");
  } catch (error) {
    const status = error instanceof RequestBodyTooLargeError ? 413 : 400;
    return NextResponse.json({ error: status === 413 ? "Request body is too large." : "Send a valid JSON URL." }, { status });
  }
  if (!value || value.length > 2048) return NextResponse.json({ error: "Enter a URL under 2,048 characters." }, { status: 400 });

  try {
    let target = value;
    for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
      const { url, address } = await validateUrl(target);
      const result = await requestHtml(url, address);
      if ([301, 302, 303, 307, 308].includes(result.status)) {
        if (!result.location || redirectCount === MAX_REDIRECTS) throw new Error("The website redirected too many times.");
        target = new URL(result.location, url).href;
        continue;
      }
      return NextResponse.json(extractMetadata(result.html, url.href), {
        headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
      });
    }
    throw new Error("The website redirected too many times.");
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to read this website." }, { status: 400 });
  }
}