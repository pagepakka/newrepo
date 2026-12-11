import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BarChart3,
  Check,
  Code2,
  Globe,
  MousePointer2,
  Send,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import { getAuthSession } from "@/lib/auth";
import { ProductShowcase } from "@/components/marketing/ProductShowcase";

const features = [
  {
    icon: Code2,
    title: "HTML mode",
    description: "Paste and publish your own landing-page HTML with a clean public link.",
  },
  {
    icon: Globe,
    title: "Ready-to-edit templates",
    description: "Start from a focused template and customize the content in the simple editor.",
  },
  {
    icon: MousePointer2,
    title: "Smart Telegram tracking",
    description: "Create a unique invite for each click and match join requests back to that click.",
  },
  {
    icon: ShieldCheck,
    title: "Meta Conversions API",
    description: "Send a server-side event when a Telegram join is confirmed.",
  },
  {
    icon: BarChart3,
    title: "Funnel analytics",
    description: "See views, clicks, join requests, confirmed joins, and Meta events together.",
  },
];

const faqs = [
  {
    question: "Can I use a landing page I already have?",
    answer:
      "Yes. Create a tracking-only setup, add the PagePakka script to your existing page, and keep your current hosting and design.",
  },
  {
    question: "How are Telegram joins matched to clicks?",
    answer:
      "When tracking is enabled, PagePakka creates a unique Telegram invite for the click and matches the bot's join-request webhook to that invite.",
  },
  {
    question: "Do I need a Telegram bot?",
    answer:
      "Yes, for unique invite links and verified join matching. Add the bot as an admin in your channel or group, then test it and set its webhook from tracking settings.",
  },
  {
    question: "Is Meta CAPI required?",
    answer:
      "No. It is optional. Add your Pixel ID and access token if you want confirmed joins sent as server-side Meta events.",
  },
];

export default async function HomePage() {
  const session = await getAuthSession();
  const primaryHref = session?.user ? "/app" : "/signup";
  const trackingHref = session?.user ? "/app/tracking-only/new" : "/signup";

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="PagePakka home" className="flex min-w-0 shrink-0 items-center">
            <Image
              src="/logo.svg"
              alt="PagePakka"
              width={138}
              height={32}
              className="h-7 w-auto sm:h-8"
              priority
            />
          </Link>
          <nav aria-label="Account navigation" className="ml-2 flex shrink-0 items-center gap-1.5 sm:gap-3">
            {session?.user ? (
              <Link
                href="/app"
                className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover sm:px-4 sm:text-sm"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 sm:px-3.5 sm:text-sm"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover sm:gap-1.5 sm:px-4 sm:text-sm"
                >
                  Get Started
                  <ArrowRight className="size-3.5 sm:size-4" />
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_72%_30%,#eaf7ee_0%,#ffffff_52%)]">
          <div aria-hidden="true" className="absolute -right-28 top-16 size-72 rounded-full bg-brand/10 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-7 px-4 py-8 sm:gap-9 sm:px-6 sm:py-14 lg:grid-cols-[0.86fr_1.14fr] lg:gap-12 lg:py-16 xl:gap-16">
            <div className="min-w-0 text-center lg:text-left">
              <div className="mb-5 inline-flex max-w-full items-center justify-center gap-2 rounded-full border border-brand/20 bg-white/90 px-3.5 py-2 text-[11px] font-semibold leading-4 text-brand-hover shadow-sm sm:text-xs">
                <Zap aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="min-w-0">Built for Telegram marketers running Meta ads</span>
              </div>
              <h1 className="mx-auto max-w-full text-[clamp(2.2rem,6.2vw,3.9rem)] font-extrabold leading-[1.04] tracking-[-0.045em] text-slate-950 lg:mx-0">
                Pakka Page.
                <span className="block whitespace-nowrap text-brand">Pakka Tracking.</span>
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-[15px] leading-7 text-slate-600 sm:text-lg lg:mx-0">
                Build and host a landing page—or keep the one you already have.
                Track the Telegram clicks that turn into real joins, then measure
                the funnel in one dashboard.
              </p>
              <div className="mx-auto mt-7 flex w-full max-w-xl flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center lg:mx-0 lg:justify-start">
                <Link
                  href={primaryHref}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-hover hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:w-auto sm:text-base"
                >
                  {session?.user ? "Open Dashboard" : "Create Free Account"}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <Link
                  href={trackingHref}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:w-auto sm:text-base"
                >
                  I already have a page
                </Link>
              </div>
              <div className="mx-auto mt-5 grid max-w-xl grid-cols-2 gap-2 text-left text-[10px] font-medium text-slate-600 sm:mt-6 sm:grid-cols-3 sm:text-[11px] lg:mx-0">
                <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-2">
                  <Check aria-hidden="true" className="size-3.5 shrink-0 text-brand" />
                  <span>No page rebuild required</span>
                </span>
                <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-2">
                  <Check aria-hidden="true" className="size-3.5 shrink-0 text-brand" />
                  <span>Click-to-join funnel</span>
                </span>
                <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-2">
                  <Check aria-hidden="true" className="size-3.5 shrink-0 text-brand" />
                  <span>Optional Meta CAPI</span>
                </span>
              </div>
            </div>
            <ProductShowcase />
          </div>
        </section>

        <section className="border-y border-slate-200 bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-brand-hover">The real conversion</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
                A click is not a join.
              </h2>
              <p className="mt-4 leading-7 text-slate-600">
                A normal link counter tells you someone tapped a button. It
                cannot tell you whether they actually requested to join your
                Telegram channel. PagePakka connects the click to a unique invite
                and matches it with the bot&apos;s join update.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Normal click counter</div>
                <div className="mt-4 flex items-center gap-3 text-slate-700">
                  <MousePointer2 className="h-5 w-5 text-amber-500" />
                  <span className="font-semibold">Button tapped</span>
                </div>
                <p className="mt-3 text-sm text-slate-500">The journey ends at the click.</p>
              </div>
              <div className="rounded-2xl border border-brand/20 bg-white p-5 shadow-sm">
                <div className="text-xs font-semibold uppercase tracking-wide text-brand-hover">PagePakka funnel</div>
                <div className="mt-4 flex items-center gap-3 text-slate-800">
                  <Users className="h-5 w-5 text-brand" />
                  <span className="font-semibold">Join request matched</span>
                </div>
                <p className="mt-3 text-sm text-slate-500">Measure clicks against confirmed joins.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-wider text-brand-hover">How it works</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">From landing page to real joins</h2>
            </div>
            <div className="mt-11 grid gap-5 md:grid-cols-3">
              {[
                {
                  number: "01",
                  title: "Create or connect",
                  text: "Build a PagePakka page, or add tracking to your existing landing page. Connect your Telegram bot.",
                },
                {
                  number: "02",
                  title: "Share your page",
                  text: "Use your hosted link or install the small tracking snippet on the external page you already use.",
                },
                {
                  number: "03",
                  title: "Track real joins",
                  text: "Match Telegram join requests to clicks and view the funnel; send confirmed joins to Meta CAPI if configured.",
                },
              ].map((step) => (
                <div key={step.number} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-sm font-bold text-brand-hover">
                    {step.number}
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-wider text-brand-hover">One simple workspace</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Everything you need to launch and measure</h2>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, description }) => (
                <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-hover">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="overflow-hidden rounded-3xl bg-brand-hover px-6 py-10 text-white sm:px-10 sm:py-12">
              <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    <Code2 className="h-3.5 w-3.5" />
                    Tracking-only mode
                  </div>
                  <h2 className="mt-4 text-2xl font-bold sm:text-3xl">Already have a page? Keep it.</h2>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-white/85 sm:text-base">
                    Create an external-page setup, copy your PagePakka snippet,
                    and paste it into your existing site. Your design and hosting
                    stay yours; PagePakka tracks views, Telegram clicks, and
                    matched join requests.
                  </p>
                </div>
                <Link
                  href={trackingHref}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand-hover transition hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Create Tracking (External Page)
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-slate-200 bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-sm font-bold uppercase tracking-wider text-brand-hover">FAQ</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Good to know</h2>
            </div>
            <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white px-5">
              {faqs.map((faq) => (
                <details key={faq.question} className="group py-4">
                  <summary className="cursor-pointer list-none pr-6 font-semibold text-slate-900 marker:hidden">
                    {faq.question}
                  </summary>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="support" className="py-14">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <Send className="mx-auto h-6 w-6 text-brand" />
            <h2 className="mt-3 text-xl font-bold text-slate-900">Support</h2>
            <p className="mt-2 text-sm text-slate-600">
              Contact details (replace with your support channels):
            </p>
            <p className="mt-3 text-sm font-medium text-slate-700">
              Telegram: @your_support_username · WhatsApp: +91-XXXXXXXXXX · Email: support@example.com
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
            <Link href="/" aria-label="PagePakka home">
              <Image
                src="/logo.svg"
                alt="PagePakka"
                width={130}
                height={30}
                className="h-7 w-auto"
              />
            </Link>
            <p>&copy; {new Date().getFullYear()} PagePakka. All rights reserved.</p>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="hover:text-slate-800">Terms</Link>
            <Link href="/privacy" className="hover:text-slate-800">Privacy</Link>
            <a href="#support" className="hover:text-slate-800">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
