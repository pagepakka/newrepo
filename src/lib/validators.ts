const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_PAGE_HTML_BYTES = 1_000_000;
export const MAX_META_PIXEL_ID_LENGTH = 32;

export function isValidMetaPixelId(pixelId: string): boolean {
  return (
    pixelId.length <= MAX_META_PIXEL_ID_LENGTH &&
    /^\d+$/.test(pixelId)
  );
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 2 && slug.length <= 80 && SLUG_REGEX.test(slug);
}

export function normalizeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  return trimmed;
}
