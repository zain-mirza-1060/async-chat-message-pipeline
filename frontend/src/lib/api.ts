import type { MessageOut } from "./types";

const getBaseUrl = () =>
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export async function fetchConversations(
  userId: string,
  conversationId?: string
): Promise<{ user_id: string; conversations: { conversation_id: string; messages: MessageOut[] }[] }> {
  const url = new URL(`${getBaseUrl()}/conversations/${encodeURIComponent(userId)}`);
  if (conversationId) url.searchParams.set("conversation_id", conversationId);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Failed to fetch: ${res.status}`);
  return res.json();
}

export async function postMessage(params: {
  user_id: string;
  conversation_id: string;
  text: string;
  client_message_id?: string;
}): Promise<MessageOut> {
  const res = await fetch(`${getBaseUrl()}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Failed to send: ${res.status}`);
  }
  return res.json();
}

export async function fetchMessageStatus(messageId: string): Promise<{
  message_id: string;
  state: string;
  assistant_text: string | null;
  last_error: string | null;
  attempt_count: number;
  processing_started_at: string | null;
  completed_at: string | null;
}> {
  const res = await fetch(`${getBaseUrl()}/messages/${messageId}/status`);
  if (!res.ok) throw new Error(`Failed to fetch status: ${res.status}`);
  return res.json();
}
