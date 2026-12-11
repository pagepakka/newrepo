"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FlaskConical,
  RefreshCw,
  Save,
  Send,
  Webhook,
} from "lucide-react";

export interface TrackingConfigView {
  id: string;
  pageId: string;
  telegramConnectionId: string | null;
  isTrackingEnabled: boolean;
  mode: string;
  defaultInviteLink: string | null;
  metaPixelId: string | null;
  hasMetaToken: boolean;
  metaTestEventCode: string | null;
  metaEventName: "Subscribe" | "Lead" | "CompleteRegistration";
  countRepeatJoins: boolean;
  autoApproveJoin: boolean;
}

export interface TelegramConnectionView {
  id: string;
  label: string | null;
  botUsername: string | null;
  botId: string | null;
  channelId: string | null;
  channelUsername: string | null;
  channelTitle: string | null;
  defaultInviteLink: string | null;
  webhookUrl: string | null;
  webhookSet: boolean;
  status: "PENDING" | "ACTIVE" | "ERROR";
  lastError: string | null;
  lastCheckedAt: string | null;
  hasToken: boolean;
}

export interface JoinEventView {
  id: string;
  clickEventId: string | null;
  matchedClickToken: string | null;
  telegramUpdateId: string | null;
  telegramUserId: string | null;
  telegramUsername: string | null;
  telegramFirstName: string | null;
  telegramLastName: string | null;
  chatId: string | null;
  chatTitle: string | null;
  chatUsername: string | null;
  inviteLinkName: string | null;
  status: string;
  isRepeat: boolean;
  createdAt: string;
}

export interface ConversionLogView {
  id: string;
  joinEventId: string | null;
  platform: string;
  eventName: string;
  eventId: string;
  status: "PENDING" | "SENT" | "FAILED" | "SKIPPED";
  errorMessage: string | null;
  isTest: boolean;
  createdAt: string;
}

interface TrackingSettingsClientProps {
  page: {
    id: string;
    name: string;
    slug: string;
    status: "DRAFT" | "PUBLISHED";
    externalUrl: string | null;
    trackingOnly: boolean;
  };
  initialFunnel: {
    views: number;
    clicks: number;
    joinRequests: number;
    confirmedJoins: number;
    metaEventsSent: number;
  };
  initialTrackingConfig: TrackingConfigView | null;
  initialConnection: TelegramConnectionView | null;
  initialJoinEvents: JoinEventView[];
  initialConversionLogs: ConversionLogView[];
}

function joinBadgeClass(status: string): string {
  switch (status) {
    case "APPROVED":
      return "bg-emerald-100 text-emerald-800";
    case "MATCHED":
      return "bg-teal-100 text-teal-800";
    case "UNMATCHED":
      return "bg-amber-100 text-amber-800";
    case "DUPLICATE":
      return "bg-slate-200 text-slate-700";
    case "FAILED":
      return "bg-red-100 text-red-700";
    default:
      return "bg-sky-100 text-sky-800";
  }
}

function logBadgeClass(status: ConversionLogView["status"]): string {
  switch (status) {
    case "SENT":
      return "bg-emerald-100 text-emerald-800";
    case "FAILED":
      return "bg-red-100 text-red-700";
    case "SKIPPED":
      return "bg-amber-100 text-amber-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export function TrackingSettingsClient({
  page,
  initialFunnel,
  initialTrackingConfig,
  initialConnection,
  initialJoinEvents,
  initialConversionLogs,
}: TrackingSettingsClientProps) {
  const [funnel, setFunnel] = useState(initialFunnel);
  const [trackingConfig, setTrackingConfig] =
    useState<TrackingConfigView | null>(initialTrackingConfig);
  const [isTrackingEnabled, setIsTrackingEnabled] = useState(
    initialTrackingConfig?.isTrackingEnabled ?? false
  );
  const [autoApproveJoin, setAutoApproveJoin] = useState(
    initialTrackingConfig?.autoApproveJoin ?? true
  );
  const [label, setLabel] = useState(initialConnection?.label || "");
  const [botToken, setBotToken] = useState("");
  const [channelId, setChannelId] = useState(initialConnection?.channelId || "");
  const [channelUsername, setChannelUsername] = useState(
    initialConnection?.channelUsername || ""
  );
  const [defaultInviteLink, setDefaultInviteLink] = useState(
    initialTrackingConfig?.mode === "TRACKING_ONLY"
      ? initialTrackingConfig.defaultInviteLink || ""
      : initialConnection?.defaultInviteLink || ""
  );

  // Meta CAPI fields
  const [metaPixelId, setMetaPixelId] = useState(
    initialTrackingConfig?.metaPixelId || ""
  );
  const [metaAccessToken, setMetaAccessToken] = useState("");
  const [metaEventName, setMetaEventName] = useState<
    "Subscribe" | "Lead" | "CompleteRegistration"
  >(initialTrackingConfig?.metaEventName || "Subscribe");
  const [metaTestEventCode, setMetaTestEventCode] = useState(
    initialTrackingConfig?.metaTestEventCode || ""
  );
  const [countRepeatJoins, setCountRepeatJoins] = useState(
    initialTrackingConfig?.countRepeatJoins ?? false
  );

  const [connection, setConnection] = useState<TelegramConnectionView | null>(
    initialConnection
  );
  const [joinEvents, setJoinEvents] =
    useState<JoinEventView[]>(initialJoinEvents);
  const [conversionLogs, setConversionLogs] = useState<ConversionLogView[]>(
    initialConversionLogs
  );

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [settingWebhook, setSettingWebhook] = useState(false);
  const [testingMeta, setTestingMeta] = useState(false);
  const [refreshingEvents, setRefreshingEvents] = useState(false);
  const [retryingMetaLogId, setRetryingMetaLogId] = useState<string | null>(null);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [snippetCopied, setSnippetCopied] = useState(false);
  const [appOrigin, setAppOrigin] = useState("");

  useEffect(() => {
    setAppOrigin(window.location.origin);
  }, []);

  const trackingSnippet = appOrigin
    ? `<script src="${appOrigin}/track.js" data-page-id="${page.id}"></script>`
    : "";

  async function handleCopySnippet() {
    try {
      await navigator.clipboard.writeText(trackingSnippet);
      setSnippetCopied(true);
      window.setTimeout(() => setSnippetCopied(false), 2000);
    } catch {
      setError(`Copy this snippet: ${trackingSnippet}`);
    }
  }

  async function handleSave(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    try {
      const res = await fetch(`/api/tracking/${page.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isTrackingEnabled,
          autoApproveJoin,
          label,
          botToken,
          channelId,
          channelUsername,
          defaultInviteLink,
          metaPixelId,
          metaAccessToken,
          metaEventName,
          metaTestEventCode,
          countRepeatJoins,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to save tracking settings.");
        return;
      }

      if (data.trackingConfig) {
        setTrackingConfig(data.trackingConfig);
      }
      setConnection(data.telegramConnection ?? null);
      setBotToken("");
      setMetaAccessToken("");
      setNotice("Tracking & Meta CAPI settings saved.");
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTestBot() {
    setError("");
    setNotice("");
    setTesting(true);

    try {
      const res = await fetch("/api/telegram/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageId: page.id,
          botToken: botToken.trim() || undefined,
          channelId: channelId.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Bot verification failed.");
        return;
      }

      if (data.telegramConnection) {
        setConnection(data.telegramConnection);
      }

      const botHandle = data.bot?.username
        ? `@${data.bot.username}`
        : data.bot?.name;
      if (data.channelWarning) {
        setNotice(`Bot connected (${botHandle}). Warning: ${data.channelWarning}`);
      } else if (data.chat?.title) {
        setNotice(
          `Bot connected (${botHandle}) and channel "${data.chat.title}" verified!`
        );
      } else {
        setNotice(`Bot connected successfully (${botHandle})!`);
      }
    } catch {
      setError("Network error while testing bot.");
    } finally {
      setTesting(false);
    }
  }

  async function handleSetWebhook() {
    setError("");
    setNotice("");
    setSettingWebhook(true);

    try {
      const res = await fetch("/api/telegram/set-webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageId: page.id }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to set webhook.");
        return;
      }

      if (data.telegramConnection) {
        setConnection(data.telegramConnection);
      }
      setNotice("Telegram webhook set successfully! Ready to receive join requests.");
    } catch {
      setError("Network error while setting webhook.");
    } finally {
      setSettingWebhook(false);
    }
  }

  async function handleSendMetaTest() {
    setError("");
    setNotice("");
    setTestingMeta(true);

    try {
      const res = await fetch(`/api/tracking/${page.id}/test-meta`, {
        method: "POST",
      });

      const data = await res.json();
      if (data?.log) {
        setConversionLogs((prev) => [data.log, ...prev]);
      }

      if (!res.ok) {
        setError(data?.error || "Meta CAPI test event failed.");
        return;
      }

      setNotice(
        data.usedTestCode
          ? `Meta test event (${data.eventName}) sent! Check Meta Events Manager -> Test Events.`
          : `Meta event (${data.eventName}) sent! Add a Test Event Code if you want it isolated in Test Events.`
      );
    } catch {
      setError("Network error while sending Meta test event.");
    } finally {
      setTestingMeta(false);
    }
  }

  async function handleRefreshEvents() {
    setRefreshingEvents(true);
    try {
      const res = await fetch(`/api/tracking/${page.id}`);
      if (res.ok) {
        const data = await res.json();
        setJoinEvents(data.recentJoinEvents || []);
        setConversionLogs(data.recentConversionLogs || []);
        if (data.funnel) {
          setFunnel(data.funnel);
        }
        if (data.telegramConnection) {
          setConnection(data.telegramConnection);
        }
        if (data.trackingConfig) {
          setTrackingConfig(data.trackingConfig);
        }
      }
    } finally {
      setRefreshingEvents(false);
    }
  }

  async function handleRetryMeta(log: ConversionLogView) {
    if (!log.joinEventId) return;
    setError("");
    setNotice("");
    setRetryingMetaLogId(log.id);

    try {
      const res = await fetch(`/api/tracking/${page.id}/retry-meta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversionLogId: log.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.log) {
          setConversionLogs((previous) => [
            data.log,
            ...previous.filter((item) => item.id !== data.log.id),
          ]);
        }
        setError(data?.error || "Meta CAPI retry failed.");
        return;
      }

      if (data?.log) {
        setConversionLogs((previous) => [
          data.log,
          ...previous.filter((item) => item.id !== data.log.id),
        ]);
      }
      setNotice(
        data.status === "SKIPPED" && data.log?.status === "SENT"
          ? "This Meta conversion was already delivered."
          : "Meta conversion retry sent successfully."
      );
      await handleRefreshEvents();
    } catch {
      setError("Network error while retrying the Meta conversion.");
    } finally {
      setRetryingMetaLogId(null);
    }
  }

  const botBadge = !connection
    ? { label: "Not configured", cls: "bg-slate-100 text-slate-700" }
    : connection.status === "ACTIVE" && connection.botUsername
      ? {
          label: `Connected (@${connection.botUsername})`,
          cls: "bg-emerald-100 text-emerald-800",
        }
      : connection.status === "ERROR"
        ? { label: "Error", cls: "bg-red-100 text-red-700" }
        : { label: "Not tested", cls: "bg-amber-100 text-amber-800" };

  const webhookBadge = !connection
    ? { label: "Not set", cls: "bg-slate-100 text-slate-700" }
    : connection.webhookSet
      ? { label: "Set", cls: "bg-emerald-100 text-emerald-800" }
      : connection.status === "ERROR"
        ? { label: "Error", cls: "bg-red-100 text-red-700" }
        : { label: "Not set", cls: "bg-amber-100 text-amber-800" };

  const hasSavedMetaConfig = Boolean(
    trackingConfig?.metaPixelId && trackingConfig?.hasMetaToken
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/app"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Telegram &amp; Meta CAPI Setup
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure Telegram webhook capture and Meta Conversions API for{" "}
              <span className="font-semibold text-slate-700">{page.name}</span>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!page.trackingOnly && (
            <Link
              href={`/app/pages/${page.id}/edit`}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Edit Page
            </Link>
          )}
          <Link
            href={`/app/pages/${page.id}/analytics`}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Analytics
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Section A: Tracking Status & Funnel */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Tracking Status
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <span className="font-semibold text-slate-900">{page.name}</span>
              {page.trackingOnly && page.externalUrl ? (
                <a
                  href={page.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex max-w-full items-center gap-1 truncate text-xs text-emerald-700 hover:underline"
                >
                  {page.externalUrl}
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              ) : (
                <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                  /p/{page.slug}
                </span>
              )}
              {!page.trackingOnly && page.status === "PUBLISHED" && (
                <a
                  href={`/p/${page.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline"
                >
                  Open public page
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {page.trackingOnly && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Install the tracking snippet
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Add this before the closing &lt;/body&gt; tag on the external page.
                    Telegram links will open a unique tracked invite.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!trackingSnippet}
                  onClick={handleCopySnippet}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-sky-300 bg-white px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-50"
                >
                  {snippetCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {snippetCopied ? "Copied" : "Copy snippet"}
                </button>
              </div>
              <code className="mt-3 block overflow-x-auto rounded-lg bg-slate-900 px-3 py-2.5 text-xs text-slate-100">
                {trackingSnippet}
              </code>
              <p className="mt-2 text-xs text-slate-500">
                For security, tracking requests are accepted only from the URL origin saved for this setup.
              </p>
            </div>
          )}

          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isTrackingEnabled}
              onChange={(e) => setIsTrackingEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-sm font-medium text-slate-800">
              Enable smart tracking
            </span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-3 border-t border-slate-100 text-center">
          <div className="rounded-lg bg-slate-50 px-3 py-2">
            <div className="text-[11px] text-slate-500">Views</div>
            <div className="text-base font-bold text-slate-900 tabular-nums">
              {funnel.views}
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 px-3 py-2">
            <div className="text-[11px] text-slate-500">Clicks</div>
            <div className="text-base font-bold text-slate-900 tabular-nums">
              {funnel.clicks}
            </div>
          </div>
          <div className="rounded-lg bg-sky-50 px-3 py-2">
            <div className="text-[11px] text-sky-700">Join Requests</div>
            <div className="text-base font-bold text-sky-700 tabular-nums">
              {funnel.joinRequests}
            </div>
          </div>
          <div className="rounded-lg bg-emerald-50 px-3 py-2">
            <div className="text-[11px] text-emerald-700">Confirmed Joins</div>
            <div className="text-base font-bold text-emerald-700 tabular-nums">
              {funnel.confirmedJoins}
            </div>
          </div>
          <div className="rounded-lg bg-violet-50 px-3 py-2 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-violet-700">Meta Events Sent</div>
            <div className="text-base font-bold text-violet-700 tabular-nums">
              {funnel.metaEventsSent}
            </div>
          </div>
        </div>
      </section>

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Section B: Telegram Connection */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-slate-900">
                1. Telegram Bot Connection
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${botBadge.cls}`}
                >
                  Bot: {botBadge.label}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${webhookBadge.cls}`}
                >
                  Webhook: {webhookBadge.label}
                </span>
              </div>
            </div>

            {connection?.lastError && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
                Last status note: {connection.lastError}
              </div>
            )}

            {connection?.webhookUrl && (
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs text-slate-600">
                <span className="font-semibold text-slate-700">Webhook URL: </span>
                <code className="font-mono break-all">{connection.webhookUrl}</code>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="tg-label"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Connection Label (optional)
                </label>
                <input
                  id="tg-label"
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Main Trading Channel"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="tg-token"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Bot Token{" "}
                  {connection?.hasToken && (
                    <span className="text-xs font-normal text-emerald-700">
                      (saved — leave blank to keep)
                    </span>
                  )}
                </label>
                <input
                  id="tg-token"
                  type="password"
                  autoComplete="off"
                  value={botToken}
                  onChange={(e) => setBotToken(e.target.value)}
                  placeholder={
                    connection?.hasToken
                      ? "••••••••••••••••••••••••"
                      : "123456789:ABCdefGHIjklMNO..."
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="tg-channel-id"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Channel / Group ID
                </label>
                <input
                  id="tg-channel-id"
                  type="text"
                  value={channelId}
                  onChange={(e) => setChannelId(e.target.value)}
                  placeholder="-1001234567890"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="tg-channel-user"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Channel Username (optional)
                </label>
                <input
                  id="tg-channel-user"
                  type="text"
                  value={channelUsername}
                  onChange={(e) => setChannelUsername(e.target.value)}
                  placeholder="@mychannel"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="tg-invite"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Default Invite Link (fallback)
              </label>
              <input
                id="tg-invite"
                type="url"
                value={defaultInviteLink}
                onChange={(e) => setDefaultInviteLink(e.target.value)}
                placeholder="https://t.me/+YourInviteCode"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={autoApproveJoin}
                onChange={(e) => setAutoApproveJoin(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-sm text-slate-700">
                <span className="font-medium text-slate-900">
                  Auto-approve matched join requests
                </span>
                <span className="block text-xs text-slate-500">
                  When ON, the bot automatically approves the user&apos;s join
                  request after matching it to a click.
                </span>
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={testing}
                onClick={handleTestBot}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {testing ? "Testing..." : "Test Bot"}
              </button>

              <button
                type="button"
                disabled={settingWebhook || !connection?.hasToken}
                onClick={handleSetWebhook}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-50 transition cursor-pointer"
              >
                <Webhook className="w-4 h-4" />
                {settingWebhook ? "Setting..." : "Set Webhook"}
              </button>
            </div>
          </section>

          {/* Section E: Meta CAPI Configuration */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  2. Meta Conversions API (CAPI)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sends server-side conversion events when a Telegram join is confirmed.
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  hasSavedMetaConfig
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {hasSavedMetaConfig ? "Configured" : "Not configured"}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="meta-pixel"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Meta Pixel (Dataset) ID
                </label>
                <input
                  id="meta-pixel"
                  type="text"
                  value={metaPixelId}
                  onChange={(e) => setMetaPixelId(e.target.value)}
                  placeholder="e.g. 123456789012345"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="meta-token"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Meta CAPI Access Token{" "}
                  {trackingConfig?.hasMetaToken && (
                    <span className="text-xs font-normal text-emerald-700">
                      (saved — leave blank to keep)
                    </span>
                  )}
                </label>
                <input
                  id="meta-token"
                  type="password"
                  autoComplete="off"
                  value={metaAccessToken}
                  onChange={(e) => setMetaAccessToken(e.target.value)}
                  placeholder={
                    trackingConfig?.hasMetaToken
                      ? "••••••••••••••••••••••••"
                      : "EAA..."
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="meta-event"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Conversion Event Name
                </label>
                <select
                  id="meta-event"
                  value={metaEventName}
                  onChange={(e) =>
                    setMetaEventName(
                      e.target.value as
                        | "Subscribe"
                        | "Lead"
                        | "CompleteRegistration"
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="Subscribe">Subscribe (Recommended)</option>
                  <option value="Lead">Lead</option>
                  <option value="CompleteRegistration">
                    CompleteRegistration
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="meta-test-code"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Test Event Code (optional)
                </label>
                <input
                  id="meta-test-code"
                  type="text"
                  value={metaTestEventCode}
                  onChange={(e) => setMetaTestEventCode(e.target.value)}
                  placeholder="e.g. TEST12345 (remove for live)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={countRepeatJoins}
                onChange={(e) => setCountRepeatJoins(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-sm text-slate-700">
                <span className="font-medium text-slate-900">
                  Count repeat joins
                </span>
                <span className="block text-xs text-slate-500">
                  When OFF (recommended), the same Telegram user will not trigger
                  duplicate Meta CAPI conversions for this page.
                </span>
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save Settings"}
              </button>

              <button
                type="button"
                disabled={testingMeta || !hasSavedMetaConfig}
                onClick={handleSendMetaTest}
                title={
                  hasSavedMetaConfig
                    ? "Send a test event to Meta Conversions API"
                    : "Save Meta Pixel ID and Access Token first"
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-100 disabled:opacity-50 transition cursor-pointer"
              >
                <FlaskConical className="w-4 h-4" />
                {testingMeta ? "Sending..." : "Send Test Event"}
              </button>
            </div>
          </section>
        </div>

        {/* Section C: How to setup */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Telegram Setup
            </h2>
            <ol className="mt-2.5 space-y-2 text-sm text-slate-600 list-decimal list-inside">
              <li>
                Create a bot with{" "}
                <span className="font-semibold text-slate-800">@BotFather</span>.
              </li>
              <li>Paste Bot Token &amp; Channel ID, then click Save Settings.</li>
              <li>
                Make the bot an{" "}
                <span className="font-semibold text-slate-800">Admin</span> in
                your channel with &ldquo;Approve new members&rdquo; enabled.
              </li>
              <li>
                Click <span className="font-semibold text-slate-800">Test Bot</span>{" "}
                &rarr;{" "}
                <span className="font-semibold text-slate-800">Set Webhook</span>.
              </li>
            </ol>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Meta CAPI Setup
            </h2>
            <ol className="mt-2.5 space-y-2 text-sm text-slate-600 list-decimal list-inside">
              <li>Open Meta Events Manager &rarr; Data Sources &rarr; your Pixel.</li>
              <li>Copy the Pixel ID from Settings.</li>
              <li>Generate a Conversions API Access Token under Settings.</li>
              <li>
                Paste your Test Event Code from the Test Events tab, click{" "}
                <span className="font-semibold text-slate-800">Save Settings</span>,
                then{" "}
                <span className="font-semibold text-slate-800">Send Test Event</span>.
              </li>
              <li>Clear Test Event Code before running live ads.</li>
            </ol>
          </div>
        </aside>
      </form>

      {/* Meta CAPI Delivery Logs */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-violet-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Meta CAPI Delivery Logs
              </h2>
              <p className="text-xs text-slate-500">
                Server-side conversion attempts and Meta Graph API responses.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={refreshingEvents}
            onClick={handleRefreshEvents}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshingEvents ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        {conversionLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No Meta CAPI events sent yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 px-5">Time</th>
                  <th className="py-3 px-5">Event</th>
                  <th className="py-3 px-5">Type</th>
                  <th className="py-3 px-5">Event ID</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Notes / Error</th>
                  <th className="py-3 px-5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {conversionLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 text-xs text-slate-600 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-5 text-xs font-semibold text-slate-900">
                      {log.eventName}
                    </td>
                    <td className="py-3 px-5 text-xs">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 font-medium ${
                          log.isTest
                            ? "bg-violet-100 text-violet-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {log.isTest ? "Test" : "Live Join"}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-xs font-mono text-slate-600">
                      {log.eventId.slice(0, 18)}...
                    </td>
                    <td className="py-3 px-5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${logBadgeClass(
                          log.status
                        )}`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-600 max-w-xs truncate">
                      {log.errorMessage || "Delivered"}
                    </td>
                    <td className="py-3 px-5">
                      {log.status === "FAILED" && log.joinEventId ? (
                        <button
                          type="button"
                          onClick={() => handleRetryMeta(log)}
                          disabled={retryingMetaLogId !== null}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          {retryingMetaLogId === log.id ? "Retrying..." : "Retry"}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section D: Recent Join Events */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Join Events
            </h2>
            <p className="text-xs text-slate-500">
              Incoming{" "}
              <code className="bg-slate-100 px-1 rounded">chat_join_request</code>{" "}
              updates captured from your Telegram webhook.
            </p>
          </div>
        </div>

        {joinEvents.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No join requests yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 px-5">Time</th>
                  <th className="py-3 px-5">Telegram User</th>
                  <th className="py-3 px-5">Chat</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Matched Click</th>
                  <th className="py-3 px-5">Invite Link Name</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {joinEvents.map((ev) => {
                  const fullName = [ev.telegramFirstName, ev.telegramLastName]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5 text-xs text-slate-600 whitespace-nowrap">
                        {new Date(ev.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-5 text-xs">
                        <div className="font-semibold text-slate-900">
                          {fullName || "Telegram User"}
                        </div>
                        <div className="text-slate-500 font-mono">
                          {ev.telegramUsername ? `@${ev.telegramUsername} · ` : ""}
                          ID: {ev.telegramUserId || "—"}
                        </div>
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-700">
                        {ev.chatTitle || ev.chatId || "—"}
                      </td>
                      <td className="py-3 px-5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${joinBadgeClass(
                            ev.status
                          )}`}
                        >
                          {ev.status}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-xs font-mono text-slate-600">
                        {ev.matchedClickToken
                          ? `${ev.matchedClickToken.slice(0, 11)}...`
                          : "—"}
                      </td>
                      <td className="py-3 px-5 text-xs font-mono text-slate-600">
                        {ev.inviteLinkName || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
