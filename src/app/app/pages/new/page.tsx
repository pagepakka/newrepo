import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import TemplatePicker from "@/components/editor/TemplatePicker";

export default function NewPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/app"
        className="inline-flex items-center gap-2 rounded-control px-2 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to overview
      </Link>

      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">Create a page</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Choose how you want to build
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted sm:text-[15px]">
          Start with a ready-made template or create a page from your own HTML.
        </p>
      </header>

      <TemplatePicker />
    </div>
  );
}
