import {
  ConversionLog,
  JoinEvent,
  TelegramConnection,
  TrackingConfig,
} from "@prisma/client";

export function maskWebhookUrl(
  webhookUrl: string | null | undefined,
  connectionId: string
): string | null {
  if (!webhookUrl) return null;
  try {
    const url = new URL(webhookUrl);
    if (url.searchParams.has("secret")) {
      url.searchParams.set("secret", "***");
    }
    return url.toString();
  } catch {
    return `/api/telegram/webhook/${connectionId}`;
  }
}

export function serializeTrackingConfig(config: TrackingConfig | null) {
  if (!config) return null;
  return {
    id: config.id,
    pageId: config.pageId,
    telegramConnectionId: config.telegramConnectionId,
    isTrackingEnabled: config.isTrackingEnabled,
    mode: config.mode,
    defaultInviteLink: config.defaultInviteLink,
    metaPixelId: config.metaPixelId,
    hasMetaToken: Boolean(config.metaAccessTokenEncrypted),
    metaTestEventCode: config.metaTestEventCode,
    metaEventName: config.metaEventName,
    countRepeatJoins: config.countRepeatJoins,
    autoApproveJoin: config.autoApproveJoin,
    updatedAt: config.updatedAt.toISOString(),
  };
}

export function serializeTelegramConnection(conn: TelegramConnection | null) {
  if (!conn) return null;
  return {
    id: conn.id,
    label: conn.label,
    botUsername: conn.botUsername,
    botId: conn.botId,
    channelId: conn.channelId,
    channelUsername: conn.channelUsername,
    channelTitle: conn.channelTitle,
    defaultInviteLink: conn.defaultInviteLink,
    webhookUrl: maskWebhookUrl(conn.webhookUrl, conn.id),
    webhookSet: conn.webhookSet,
    status: conn.status,
    lastError: conn.lastError,
    lastCheckedAt: conn.lastCheckedAt ? conn.lastCheckedAt.toISOString() : null,
    hasToken: Boolean(conn.botTokenEncrypted),
  };
}

export type JoinEventWithClick = JoinEvent & {
  clickEvent?: { clickToken: string } | null;
};

export function serializeJoinEvent(event: JoinEventWithClick) {
  return {
    id: event.id,
    clickEventId: event.clickEventId,
    matchedClickToken: event.clickEvent?.clickToken ?? null,
    telegramUpdateId: event.telegramUpdateId,
    telegramUserId: event.telegramUserId,
    telegramUsername: event.telegramUsername,
    telegramFirstName: event.telegramFirstName,
    telegramLastName: event.telegramLastName,
    chatId: event.chatId,
    chatTitle: event.chatTitle,
    chatUsername: event.chatUsername,
    inviteLinkName: event.inviteLinkName,
    status: event.status,
    isRepeat: event.isRepeat,
    createdAt: event.createdAt.toISOString(),
  };
}

export function serializeConversionLog(log: ConversionLog) {
  return {
    id: log.id,
    joinEventId: log.joinEventId,
    platform: log.platform,
    eventName: log.eventName,
    eventId: log.eventId,
    status: log.status,
    errorMessage: log.errorMessage,
    requestPayload: log.requestPayload,
    responsePayload: log.responsePayload,
    isTest: !log.joinEventId,
    createdAt: log.createdAt.toISOString(),
  };
}
