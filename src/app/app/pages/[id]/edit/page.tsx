import { notFound, redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getHtmlFromContent } from "@/types/page";
import { PageEditorForm } from "@/components/editor/PageEditorForm";
import BlocksEditor from "@/components/editor/BlocksEditor";
import { getTemplateByKey } from "@/lib/templates";
import type { BlocksContent, TemplateKey } from "@/types/blocks";

export const dynamic = "force-dynamic";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeTemplateKey(value: unknown): TemplateKey | null {
  const key = value === "free-guide" ? "lead-magnet" : value;
  return typeof key === "string" && getTemplateByKey(key) ? key as TemplateKey : null;
}

function getBlocksContent(value: unknown, storedTemplateKey: string | null): BlocksContent {
  const raw = isRecord(value) ? value : {};
  const rawSections = isRecord(raw.sections) ? raw.sections : {};
  const templateKey =
    normalizeTemplateKey(raw.templateKey) ??
    normalizeTemplateKey(storedTemplateKey) ??
    "telegram-community";
  const defaults = getTemplateByKey(templateKey)!.content;
  const rawTheme = isRecord(raw.theme) ? raw.theme : {};
  const hero = isRecord(rawSections.hero) ? rawSections.hero : {};
  const benefits = isRecord(rawSections.benefits) ? rawSections.benefits : {};
  const about = isRecord(rawSections.about) ? rawSections.about : {};
  const cta = isRecord(rawSections.cta) ? rawSections.cta : {};
  const faq = isRecord(rawSections.faq) ? rawSections.faq : {};
  const footer = isRecord(rawSections.footer) ? rawSections.footer : {};

  return {
    version: 1,
    templateKey,
    theme: { ...defaults.theme, ...rawTheme } as BlocksContent["theme"],
    sections: {
      hero: { ...defaults.sections.hero, ...hero } as BlocksContent["sections"]["hero"],
      benefits: {
        ...defaults.sections.benefits,
        ...benefits,
        items: Array.isArray(benefits.items) ? benefits.items : defaults.sections.benefits.items,
      } as BlocksContent["sections"]["benefits"],
      about: { ...defaults.sections.about, ...about } as BlocksContent["sections"]["about"],
      cta: {
        ...defaults.sections.cta,
        ...cta,
        text: typeof cta.text === "string" ? cta.text : "",
      } as BlocksContent["sections"]["cta"],
      faq: {
        ...defaults.sections.faq,
        ...faq,
        items: Array.isArray(faq.items) ? faq.items : defaults.sections.faq.items,
      } as BlocksContent["sections"]["faq"],
      footer: { ...defaults.sections.footer, ...footer } as BlocksContent["sections"]["footer"],
    },
  };
}

interface EditPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}

export default async function EditPage({ params, searchParams }: EditPageProps) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const [{ id }, { created }] = await Promise.all([params, searchParams]);

  const page = await prisma.page.findFirst({
    where: { id, userId: session.user.id },
  });

  if (!page) {
    notFound();
  }

  if (page.mode === "BLOCKS") {
    return (
      <BlocksEditor
        initialPage={{
          id: page.id,
          name: page.name,
          slug: page.slug,
          status: page.status,
          seoTitle: page.seoTitle || "",
          seoDescription: page.seoDescription || "",
          mode: "BLOCKS",
          content: getBlocksContent(page.content, page.templateKey),
        }}
      />
    );
  }

  return (
    <PageEditorForm
      mode="edit"
      justCreated={created === "1"}
      initialData={{
        id: page.id,
        name: page.name,
        slug: page.slug,
        status: page.status,
        seoTitle: page.seoTitle || "",
        seoDescription: page.seoDescription || "",
        html: getHtmlFromContent(page.content),
      }}
    />
  );
}
