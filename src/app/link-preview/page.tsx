import { createPageMetadata } from "../page-metadata";
import LinkPreview from "./link-preview";

export const metadata = createPageMetadata({
  title: "Link Preview | Discapp",
  description: "Preview website link embeds and Discord components from Open Graph metadata.",
  path: "/link-preview",
});

export default function LinkPreviewPage() {
  return <LinkPreview />;
}