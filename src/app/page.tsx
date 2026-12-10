import Link from "next/link";
import { ArrowRight, BarChart3, Code2, Globe, ShieldCheck, Zap } from "lucide-react";
import { getAuthSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getAuthSession();

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white text-sm font-extrabold">
              P
            </span>
            <span>PagePakka</span>
          </Link>

          <nav className="flex items-center gap-3">
            {session?.user ? (
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700 mb-6">
            <Zap className="w-3.5 h-3.5" />
            Built for Telegram Marketers Running Meta Ads
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 max-w-3xl mx-auto leading-tight">
            Pakka Page. <span className="text-emerald-600">Pakka Tracking.</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            Publish mobile-first landing pages in seconds, host them on clean public links,
            and track every visitor view and Telegram join click from one simple dashboard.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={session?.user ? "/app" : "/signup"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
            >
              {session?.user ? "Open Dashboard" : "Create Free Account"}
              <ArrowRight className="w-4 h-4" />
            </Link>
            {!session?.user && (
              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Log In
              </Link>
            )}
          </div>
        </section>

        <section className="border-t border-slate-200 bg-slate-50 py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl font-bold text-center text-slate-900 mb-10">
              Everything you need to launch fast
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 mb-4">
                  <Code2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold mb-2">HTML Mode Creator</h3>
                <p className="text-sm text-slate-600">
                  Paste your custom HTML landing page, set your slug and SEO meta tags, and
                  save drafts or publish anytime.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700 mb-4">
                  <Globe className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Fast Mobile Hosting</h3>
                <p className="text-sm text-slate-600">
                  Every published page gets a lightweight, mobile-ready public URL at{" "}
                  <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">/p/your-slug</code>{" "}
                  with zero bloat.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700 mb-4">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Auto Click Tracking</h3>
                <p className="text-sm text-slate-600">
                  Our lightweight script automatically records page views and clicks on your
                  Telegram join buttons and links.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Ready for Telegram bot join verification &amp; Meta CAPI in upcoming phases.
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <p>&copy; {new Date().getFullYear()} PagePakka. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="hover:text-slate-800">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-slate-800">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
