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
          We store account details and password hashes, and collect landing page
          analytics including visitor IP addresses, user-agent strings, Meta
          identifiers and click attribution values such as fbp, fbc, and fbclid.
          When Telegram tracking is enabled, we also process Telegram user IDs,
          usernames, names, chat details, and join-request event data.
        </p>
        <p className="text-sm text-slate-600 leading-relaxed">
          If configured, confirmed join events and associated attribution data
          are sent to Meta through its Conversions API (CAPI). Integration
          credentials are encrypted and used only to provide these features.
        </p>
        <p className="text-sm text-slate-600 leading-relaxed">
          We retain analytics, Telegram events, and conversion delivery records
          while they are needed to provide the service. Deleting a page removes
          its associated event history; a Telegram connection shared by other
          pages remains active. We do not currently run automatic time-based
          deletion of records. Contact support@pagepakka.com for privacy
          questions or deletion requests.
        </p>
      </div>
    </div>
  );
}
