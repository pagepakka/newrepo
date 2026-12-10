import { prisma } from "@/lib/db";

export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export async function generateUniqueSlug(
  rawInput: string,
  excludePageId?: string
): Promise<string> {
  const base = sanitizeSlug(rawInput) || "page";
  let candidate = base;
  let counter = 1;

  while (true) {
    const existing = await prisma.page.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing || existing.id === excludePageId) {
      return candidate;
    }

    counter += 1;
    candidate = `${base}-${counter}`;
  }
}
