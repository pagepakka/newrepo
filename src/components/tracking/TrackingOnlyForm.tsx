"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";

interface ExistingConnection {
  id: string;
  label: string | null;
  botUsername: string | null;
  channelId: string | null;
  channelTitle: string | null;
}

interface TrackingOnlyFormProps {
  connections: ExistingConnection[];
}

export function TrackingOnlyForm({ connections }: TrackingOnlyFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [connectionId, setConnectionId] = useState("");
  const [botToken, setBotToken] = useState("");
  const [channelId, setChannelId] = useState("");
  const [defaultInviteLink, setDefaultInviteLink] = useState("");
  const [metaPixelId, setMetaPixelId] = useState("");
  const [metaAccessToken, setMetaAccessToken] = useState("");
  const [metaEventName, setMetaEventName] = useState("Subscribe");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selectedConnection = connections.find(
    (connection) => connection.id === connectionId
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await fetch("/api/tracking-only", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          externalUrl,
          telegramConnectionId: connectionId,
          botToken,
          channelId,
          defaultInviteLink,
          metaPixelId,
          metaAccessToken,
          metaEventName,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || "Could not create tracking setup.");
        return;
      }
      router.push(`/app/pages/${data.page.id}/tracking`);
    } catch {
      setError("Network error while creating the tracking setup.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/app"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Dashboard
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Create Tracking (External Page)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Keep your existing landing page and add measurable Telegram joins.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"
      >
        <section className="space-y-4">
          <h2 className="font-semibold text-slate-900">External landing page</h2>
          <label className="block text-sm font-medium text-slate-700">
            Name / label
            <input
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Summer campaign"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            External landing page URL
            <input
              required
              type="url"
              value={externalUrl}
              onChange={(event) => setExternalUrl(event.target.value)}
              placeholder="https://example.com/landing"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </label>
        </section>

        <section className="space-y-4 border-t border-slate-100 pt-5">
          <div>
            <h2 className="font-semibold text-slate-900">Telegram tracking</h2>
            <p className="mt-1 text-xs text-slate-500">
              The bot must be an admin with invite-link and join-request permissions.
            </p>
          </div>
          <label className="block text-sm font-medium text-slate-700">
            Use an existing connected bot
            <select
              value={connectionId}
              onChange={(event) => {
                setConnectionId(event.target.value);
                setBotToken("");
                setChannelId("");
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="">Connect a new bot</option>
              {connections.map((connection) => (
                <option key={connection.id} value={connection.id}>
                  {connection.label || (connection.botUsername ? `@${connection.botUsername}` : "Telegram bot")}
                  {connection.channelTitle ? ` — ${connection.channelTitle}` : ""}
                </option>
              ))}
            </select>
            {connections.length === 0 && (
              <span className="mt-1 block text-xs text-slate-500">
                No active bot connections with a channel are available yet.
              </span>
            )}
          </label>

          {selectedConnection ? (
            <div className="rounded-lg bg-slate-50 px-3.5 py-3 text-sm text-slate-700">
              <span className="font-medium">Configured channel ID: </span>
              <code className="font-mono">{selectedConnection.channelId}</code>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Telegram bot token
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  value={botToken}
                  onChange={(event) => setBotToken(event.target.value)}
                  placeholder="123456789:ABC..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Channel / group ID
                <input
                  required
                  value={channelId}
                  onChange={(event) => setChannelId(event.target.value)}
                  placeholder="-1001234567890"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </label>
            </div>
          )}

          <label className="block text-sm font-medium text-slate-700">
            Telegram invite link (fallback, optional)
            <input
              type="url"
              value={defaultInviteLink}
              onChange={(event) => setDefaultInviteLink(event.target.value)}
              placeholder="https://t.me/+yourInviteCode"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </label>
        </section>

        <section className="space-y-4 border-t border-slate-100 pt-5">
          <div>
            <h2 className="font-semibold text-slate-900">Meta Conversions API</h2>
            <p className="mt-1 text-xs text-slate-500">
              Optional. Credentials are encrypted and events are sent for matched joins.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Meta Pixel ID
              <input
                value={metaPixelId}
                onChange={(event) => setMetaPixelId(event.target.value)}
                placeholder="123456789012345"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Meta CAPI Access Token
              <input
                type="password"
                autoComplete="new-password"
                value={metaAccessToken}
                onChange={(event) => setMetaAccessToken(event.target.value)}
                placeholder="EAA..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Meta event name
              <select
                value={metaEventName}
                onChange={(event) => setMetaEventName(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="Subscribe">Subscribe</option>
                <option value="Lead">Lead</option>
                <option value="CompleteRegistration">CompleteRegistration</option>
              </select>
            </label>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Bot and Meta tokens are encrypted before storage.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? "Creating..." : "Create tracking setup"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
