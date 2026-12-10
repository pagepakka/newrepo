export interface HtmlPageContent {
  mode: "html";
  html: string;
}

export function getHtmlFromContent(content: unknown): string {
  if (
    content &&
    typeof content === "object" &&
    "html" in content &&
    typeof (content as { html?: unknown }).html === "string"
  ) {
    return (content as { html: string }).html;
  }
  return "";
}
