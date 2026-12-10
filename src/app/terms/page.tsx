import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 px-4 py-12">
      <div className="max-w-2xl mx-auto space-y-4">
        <Link href="/" className="text-sm font-medium text-emerald-600 hover:underline">
          &larr; Back to PagePakka
        </Link>
        <h1 className="text-2xl font-bold">Terms of Service</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          PagePakka provides landing page hosting and link analytics tools for marketers.
          You are responsible for the HTML content you publish and for complying with
          applicable laws and platform policies.
        </p>
      </div>
    </div>
  );
}
