"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, ExternalLink, LoaderCircle } from "lucide-react";

const SEARCH_WINDOW_MS = 60_000;
const MAX_SEARCHES_PER_WINDOW = 5;
const SEARCH_TIMESTAMPS_KEY = "discapp-link-preview-searches";

type JsonRecord = Record<string, unknown>;
type PreviewData = {
  url: string;
  siteName: string;
  title: string;
  description: string;
  image: string;
  themeColor: string;
  component: unknown;
};

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as JsonRecord : null;
}

function asText(value: unknown) {
  return typeof value === "string" ? value : "";
}

function safeImageUrl(value: string) {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
    if (url.protocol !== "https:" || (url.port && url.port !== "443") || url.username || url.password || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname) || hostname.startsWith("[") || hostname === "localhost" || /\.(?:localhost|local|internal|onion)$/.test(hostname)) return "";
    return url.href;
  } catch {
    return "";
  }
}

function readRecentSearches(fallback: number[], now: number) {
  let stored: number[] = [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(SEARCH_TIMESTAMPS_KEY) ?? "[]");
    if (Array.isArray(parsed)) stored = parsed.filter((timestamp): timestamp is number => Number.isSafeInteger(timestamp));
  } catch {
    stored = [];
  }
  return [...new Set([...stored, ...fallback])].filter((timestamp) => timestamp > now - SEARCH_WINDOW_MS);
}

function getComponentRoot(payload: unknown) {
  const record = asRecord(payload);
  const component = asRecord(record?.component);
  return component?.type === 17 ? component : null;
}

function DiscordComponent({ item }: { item: unknown }): ReactNode {
  const component = asRecord(item);
  if (!component) return null;
  const type = component.type;

  if (type === 10) {
    const content = asText(component.content);
    const heading = content.match(/^# (.+?)(?:\n|$)/);
    return (
      <div className="link-preview-text">
        {heading && <strong>{heading[1]}</strong>}
        <span>{heading ? content.slice(heading[0].length).trimStart() : content}</span>
      </div>
    );
  }

  if (type === 11) {
    const media = asRecord(component.media);
    const url = safeImageUrl(asText(media?.url));
    return url ? <img className="link-preview-media" src={url} alt="" referrerPolicy="no-referrer" /> : null;
  }

  if (type === 12) {
    const items = Array.isArray(component.items) ? component.items : [];
    const images = items.map((entry) => safeImageUrl(asText(asRecord(asRecord(entry)?.media)?.url))).filter(Boolean);
    return images.length ? <div className="link-preview-gallery">{images.map((url, index) => <img key={`${url}-${index}`} src={url} alt="" referrerPolicy="no-referrer" />)}</div> : null;
  }

  if (type === 14) return <hr className="link-preview-divider" />;

  if (type === 9) {
    const children = Array.isArray(component.components) ? component.components : [];
    const accessory = asRecord(component.accessory);
    const media = asRecord(accessory?.media);
    const accessoryUrl = safeImageUrl(asText(media?.url));
    return (
      <div className="link-preview-section">
        <div>{children.map((child, index) => <DiscordComponent key={index} item={child} />)}</div>
        {accessoryUrl && <img className="link-preview-accessory" src={accessoryUrl} alt="" referrerPolicy="no-referrer" />}
        {accessory?.type === 2 && <DiscordComponent item={accessory} />}
      </div>
    );
  }

  if (type === 1) {
    const children = Array.isArray(component.components) ? component.components : [];
    return <div className="link-preview-buttons">{children.map((child, index) => <DiscordComponent key={index} item={child} />)}</div>;
  }

  if (type === 2) {
    const emoji = asRecord(component.emoji);
    const emojiId = asText(emoji?.id);
    const emojiName = asText(emoji?.name);
    const emojiUrl = emojiId ? `https://cdn.discordapp.com/emojis/${emojiId}.${emoji?.animated === true ? "gif" : "png"}?size=48` : "";
    const label = asText(component.label);
    return (
      <span className="link-preview-button">
        {emojiUrl ? <img src={emojiUrl} alt="" referrerPolicy="no-referrer" /> : emojiName}
        {label}
        {component.style === 5 && <ExternalLink size={12} aria-hidden="true" />}
      </span>
    );
  }

  return null;
}

export default function LinkPreview() {
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [view, setView] = useState<"embed" | "components">("embed");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recentSearches, setRecentSearches] = useState<number[]>([]);
  const [clock, setClock] = useState(0);
  const fallbackSearches = useRef<number[]>([]);

  useEffect(() => {
    const refresh = () => {
      const now = Date.now();
      setClock(now);
      setRecentSearches(readRecentSearches(fallbackSearches.current, now));
    };
    refresh();
    const interval = window.setInterval(refresh, 1000);
    window.addEventListener("storage", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const loadPreview = async (event?: FormEvent) => {
    event?.preventDefault();
    const value = url.trim();
    if (!value) {
      setError("Enter a website URL to preview.");
      return;
    }

    const now = Date.now();
    const recent = readRecentSearches(fallbackSearches.current, now);
    if (recent.length >= MAX_SEARCHES_PER_WINDOW) {
      setRecentSearches(recent);
      setClock(now);
      setError("Search limit reached. Please wait for the timer to reset.");
      return;
    }
    const updatedSearches = [...recent, now];
    fallbackSearches.current = updatedSearches;
    try {
      window.localStorage.setItem(SEARCH_TIMESTAMPS_KEY, JSON.stringify(updatedSearches));
    } catch {
    }
    setRecentSearches(updatedSearches);
    setClock(now);

    const normalized = /^https:\/\//i.test(value) ? value : `https://${value}`;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/link-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: normalized }),
      });
      const result = await response.json() as PreviewData & { error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to read this website.");
      setPreview(result);
      setUrl(result.url);
      setView(getComponentRoot(result.component) ? "components" : "embed");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to read this website.");
    } finally {
      setLoading(false);
    }
  };

  const updatePreview = (key: "siteName" | "title" | "description" | "image" | "themeColor", value: string) => {
    setPreview((current) => current ? { ...current, [key]: value } : current);
  };

  const componentRoot = getComponentRoot(preview?.component);
  const componentColor = typeof componentRoot?.accent_color === "number"
    ? `#${componentRoot.accent_color.toString(16).padStart(6, "0").slice(-6)}`
    : preview?.themeColor ?? "#5865f2";
  const componentChildren = Array.isArray(componentRoot?.components) ? componentRoot.components : [];
  const rateLimitUntil = recentSearches.length >= MAX_SEARCHES_PER_WINDOW ? recentSearches[0] + SEARCH_WINDOW_MS : 0;
  const secondsUntilReset = Math.max(0, Math.ceil((rateLimitUntil - clock) / 1000));
  const searchesRemaining = Math.max(0, MAX_SEARCHES_PER_WINDOW - recentSearches.length);

  return (
    <main className="tool-page link-preview-page">
      <header className="tool-page-heading">
        <h1>Link Preview</h1>
        <p>See the link embed and website components Discord can read from a page.</p>
      </header>

      <form className="link-preview-url-form" onSubmit={loadPreview}>
        <label htmlFor="link-preview-url">Website URL</label>
        <div className="link-preview-url-control">
          <input id="link-preview-url" type="text" inputMode="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com" />
          <button type="submit" disabled={loading || searchesRemaining === 0} aria-busy={loading}>
            {loading ? <LoaderCircle size={16} className="link-preview-spinner" aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
            Search
          </button>
        </div>
        {error && <p className="link-preview-error" role="alert">{error}</p>}
        <p className="link-preview-hint" aria-live="polite">
          {loading ? "Fetching the page's metadata..." : <> {searchesRemaining > 0 ? `${searchesRemaining} of ${MAX_SEARCHES_PER_WINDOW} searches remaining this minute. This helps prevent abuse!` : `Search again in ${secondsUntilReset}s.`}</>}
        </p>
      </form>

      {preview ? (
        <div className="link-preview-workspace">
          <section className="link-preview-fields" aria-label="Page metadata">
            <div className="link-preview-fields-heading"><h2>Metadata</h2><span>{new URL(preview.url).hostname}</span></div>
            <label>Site name<input value={preview.siteName} onChange={(event) => updatePreview("siteName", event.target.value)} /></label>
            <label>Title<input value={preview.title} onChange={(event) => updatePreview("title", event.target.value)} /></label>
            <label>Description<textarea value={preview.description} onChange={(event) => updatePreview("description", event.target.value)} /></label>
            <label>Preview Image<input value={preview.image} onChange={(event) => updatePreview("image", event.target.value)} placeholder="No image found" /></label>
            <label className="link-preview-color-label">Embed color<input type="color" value={/^#[\da-f]{6}$/i.test(preview.themeColor) ? preview.themeColor : "#5865f2"} onChange={(event) => updatePreview("themeColor", event.target.value)} /></label>
          </section>

          <section className="link-preview-result" aria-label="Discord preview">
            <div className="link-preview-result-heading">
              <div className="link-preview-tabs" role="tablist" aria-label="Preview format">
                <button type="button" role="tab" aria-selected={view === "embed"} onClick={() => setView("embed")}>Link embed</button>
                <button type="button" role="tab" aria-selected={view === "components"} onClick={() => setView("components")}>Components</button>
              </div>
            </div>
            <div className="link-preview-chat">
              <div className="link-preview-message-avatar">CD</div>
              <div className="link-preview-message-body">
                <div className="link-preview-message-meta"><strong>CoolDude</strong><span>Today at 12:00 PM</span></div>
                <p className="link-preview-message-link">{preview.url}</p>
                {view === "embed" ? (
                  <article className="link-preview-og" style={{ borderLeftColor: preview.themeColor }}>
                    <div className="link-preview-og-copy">
                      <p className="link-preview-og-site">{preview.siteName}</p>
                      {preview.title && <p className="link-preview-og-title">{preview.title}</p>}
                      {preview.description && <p className="link-preview-og-description">{preview.description}</p>}
                    </div>
                    {safeImageUrl(preview.image) && <img className="link-preview-og-image" src={safeImageUrl(preview.image)} alt="" referrerPolicy="no-referrer" />}
                    <div className="link-preview-og-copy">
                      <p className="link-preview-og-domain">{new URL(preview.url).hostname}</p>
                    </div>
                  </article>
                ) : componentRoot ? (
                  <article className="link-preview-component-card" style={{ borderLeftColor: componentColor }}>
                    {componentChildren.map((item, index) => <DiscordComponent key={index} item={item} />)}
                  </article>
                ) : (
                  <div className="link-preview-no-components">No Discord website component payload found on this page.</div>
                )}
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div className="link-preview-empty" aria-live="polite">
          <div className="link-preview-empty-mark"><ExternalLink size={21} /></div>
          <strong>Your preview will appear here</strong>
          <span>Enter a public HTTPS page to inspect its Open Graph metadata and Discord component payload.</span>
        </div>
      )}
    </main>
  );
}