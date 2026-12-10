import { notFound, redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getHtmlFromContent } from "@/types/page";
import { PageEditorForm } from "@/components/editor/PageEditorForm";

export const dynamic = "force-dynamic";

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
