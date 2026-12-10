interface TelegramApiResponse<T> {
  ok: boolean;
  result?: T;
  description?: string;
  error_code?: number;
}

export interface TelegramBotInfo {
  id: string;
  username: string | null;
  name: string;
}

export interface TelegramChatInfo {
  id: string;
  title: string | null;
  username: string | null;
  type: string | null;
}

export interface TelegramWebhookInfo {
  url: string;
  pendingUpdateCount: number;
  lastErrorMessage: string | null;
}

async function callTelegramApi<T>(
  botToken: string,
  method: string,
  options?: { method?: "GET" | "POST"; body?: Record<string, unknown> }
): Promise<T> {
  const httpMethod = options?.method ?? "GET";
  const endpoint = `https://api.telegram.org/bot${botToken}/${method}`;

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: httpMethod,
      headers: options?.body ? { "Content-Type": "application/json" } : undefined,
      body: options?.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new Error(`Unable to reach Telegram API (${method}).`);
  }

  let data: TelegramApiResponse<T>;
  try {
    data = (await res.json()) as TelegramApiResponse<T>;
  } catch {
    throw new Error(`Invalid response from Telegram API (${method}).`);
  }

  if (!res.ok || !data.ok || data.result === undefined) {
    const desc = data.description || `Telegram API error (${res.status})`;
    throw new Error(desc);
  }

  return data.result;
}

export async function getTelegramMe(botToken: string): Promise<TelegramBotInfo> {
  const result = await callTelegramApi<{
    id: number;
    username?: string;
    first_name?: string;
  }>(botToken, "getMe");

  return {
    id: String(result.id),
    username: result.username || null,
    name: result.first_name || result.username || "Telegram Bot",
  };
}

export async function getTelegramChat(
  botToken: string,
  chatId: string
): Promise<TelegramChatInfo> {
  const result = await callTelegramApi<{
    id: number | string;
    title?: string;
    username?: string;
    type?: string;
  }>(botToken, "getChat", {
    method: "POST",
    body: { chat_id: chatId },
  });

  return {
    id: String(result.id),
    title: result.title || null,
    username: result.username || null,
    type: result.type || null,
  };
}

export async function setTelegramWebhook(
  botToken: string,
  webhookUrl: string
): Promise<boolean> {
  return callTelegramApi<boolean>(botToken, "setWebhook", {
    method: "POST",
    body: {
      url: webhookUrl,
      allowed_updates: ["chat_join_request"],
      drop_pending_updates: false,
    },
  });
}

export async function deleteTelegramWebhook(botToken: string): Promise<boolean> {
  return callTelegramApi<boolean>(botToken, "deleteWebhook", {
    method: "POST",
    body: { drop_pending_updates: false },
  });
}

export async function getTelegramWebhookInfo(
  botToken: string
): Promise<TelegramWebhookInfo> {
  const result = await callTelegramApi<{
    url?: string;
    pending_update_count?: number;
    last_error_message?: string;
  }>(botToken, "getWebhookInfo");

  return {
    url: result.url || "",
    pendingUpdateCount: result.pending_update_count ?? 0,
    lastErrorMessage: result.last_error_message || null,
  };
}

export async function createTelegramChatInviteLink(
  botToken: string,
  chatId: string,
  name: string
): Promise<{ inviteLink: string; name: string }> {
  const safeName = name.slice(0, 32);
  const result = await callTelegramApi<{
    invite_link: string;
    name?: string;
  }>(botToken, "createChatInviteLink", {
    method: "POST",
    body: {
      chat_id: chatId,
      name: safeName,
      creates_join_request: true,
    },
  });

  if (!result.invite_link) {
    throw new Error("Telegram did not return an invite_link.");
  }

  return {
    inviteLink: result.invite_link,
    name: result.name || safeName,
  };
}

export async function approveTelegramChatJoinRequest(
  botToken: string,
  chatId: string,
  userId: string | number
): Promise<boolean> {
  const numericUserId = Number(userId);
  if (!Number.isFinite(numericUserId)) {
    throw new Error("Invalid Telegram user_id for approval.");
  }

  return callTelegramApi<boolean>(botToken, "approveChatJoinRequest", {
    method: "POST",
    body: {
      chat_id: chatId,
      user_id: numericUserId,
    },
  });
}

export async function isTelegramChatMember(
  botToken: string,
  chatId: string,
  userId: string | number
): Promise<boolean> {
  const numericUserId = Number(userId);
  if (!Number.isFinite(numericUserId)) {
    throw new Error("Invalid Telegram user_id for membership check.");
  }

  const result = await callTelegramApi<{
    status: string;
    is_member?: boolean;
  }>(botToken, "getChatMember", {
    method: "POST",
    body: { chat_id: chatId, user_id: numericUserId },
  });

  return (
    result.status === "creator" ||
    result.status === "administrator" ||
    result.status === "member" ||
    (result.status === "restricted" && result.is_member === true)
  );
}
