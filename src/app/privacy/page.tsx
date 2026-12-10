import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 px-4 py-12">
      <div className="max-w-2xl mx-auto space-y-4">
        <Link href="/" className="text-sm font-medium text-emerald-600 hover:underline">
          &larr; Back to PagePakka
        </Link>
        <h1 className="text-2xl font-bold">Privacy Policy</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          We store account credentials securely using salted password hashes and collect
          basic landing page view and click analytics for your published pages.
        </p>
      </div>
    </div>
  );
}
