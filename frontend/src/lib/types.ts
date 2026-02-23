export interface MessageOut {
  message_id: string;
  user_id: string;
  conversation_id: string;
  client_message_id: string;
  seq: number;
  text: string;
  state: string;
  assistant_text: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface DisplayMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  status?: "sending" | "failed";
  seq: number;
  createdAt: string;
  assistantText?: string | null;
  lastError?: string | null;
}
