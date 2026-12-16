import type { MetadataRoute } from "next";
import { newsletterIndex } from "./data/newsletters";

const paths = [
  "/",
  "/ansi-builder",
  "/asset-compressor",
  "/asset-resizer",
  "/asset-stealer",
  "/about",
  "/automod-library",
  "/automod-permission-decoder",
  "/automod-tester",
  "/channel-beautifier",
  "/link-preview",
  "/meta-component-builder",
  "/message-spoofer",
  "/font-generator",
  "/gradient-finder",
  "/invite-qr-code",
  "/markdown-cheatsheet",
  "/mention-generator",
  "/modal-builder",
  "/news",
  "/permission-calculator",
  "/privacy",
  "/regex-creator",
  "/role-icon-maker",
  "/rpc-builder",
  "/server-lookup",
  "/snowflake-decoder",
  "/soundboard-studio",
  "/space-generator",
  "/symbol-library",
  "/terms-of-use",
  "/timestamp-generator",
  "/user-lookup",
  "/video-compressor",
  "/vanity-checker",
  "/vanity-url",
  "/webhook-builder",
  "/webhook-json-formatter",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const articlePaths = newsletterIndex.map(({ slug }) => `/news/${slug}`);
  const internalEntries: MetadataRoute.Sitemap = [...paths, ...articlePaths].map((path) => ({
    url: `https://discapp.org${path}`,
    changeFrequency: path.startsWith("/news") ? ("weekly" as const) : ("monthly" as const),
    priority: path === "/" ? 1 : path === "/privacy" || path === "/terms-of-use" ? 0.3 : path === "/about" ? 0.8 : path.startsWith("/news/") ? 0.7 : 0.8,
  }));

  return [
    ...internalEntries,
    {
      url: "https://experiments.discapp.org",
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
  ];
}