"use client";

import { useCallback, useEffect, useReducer } from "react";
import { fetchConversations, postMessage } from "./api";
import type { DisplayMessage } from "./types";

const DEFAULT_USER = "user_1";
const DEFAULT_CONVERSATION = "conv_1";

type State = {
  messages: DisplayMessage[];
  isLoading: boolean;
  error: string | null;
  isSending: boolean;
};

type Action =
  | { type: "LOAD_START" }
  | { type: "LOAD_SUCCESS"; payload: DisplayMessage[] }
  | { type: "LOAD_ERROR"; payload: string }
  | { type: "SEND_START"; payload: DisplayMessage }
  | { type: "SEND_SUCCESS"; payload: { clientId: string; serverMsg: { id: string; seq: number; createdAt: string } } }
  | { type: "SEND_ERROR"; payload: { clientId: string; error: string } }
  | { type: "RETRY" }
  | { type: "RETRY_MESSAGE"; payload: { messageId: string } }
  | { type: "RETRY_MESSAGE_SUCCESS"; payload: { oldId: string; serverMsg: { id: string; seq: number; createdAt: string } } }
  | { type: "RETRY_MESSAGE_ERROR"; payload: { messageId: string; error: string } }
  | { type: "UPDATE_ASSISTANT"; payload: { messageId: string; assistantText: string } };

function toDisplayMessage(m: {
  message_id: string;
  seq: number;
  text: string;
  assistant_text: string | null;
  last_error: string | null;
  created_at: string;
}): DisplayMessage {
  return {
    id: m.message_id,
    role: "user",
    text: m.text,
    status: m.last_error ? "failed" : undefined,
    seq: m.seq,
    createdAt: m.created_at,
    assistantText: m.assistant_text,
    lastError: m.last_error,
  };
}

function flattenToDisplay(convs: { conversation_id: string; messages: { message_id: string; seq: number; text: string; assistant_text: string | null; last_error: string | null; created_at: string }[] }[]): DisplayMessage[] {
  const out: DisplayMessage[] = [];
  for (const c of convs) {
    for (const m of c.messages) {
      const dm = toDisplayMessage(m);
      out.push(dm);
      if (dm.assistantText) {
        out.push({
          id: `${dm.id}-assistant`,
          role: "assistant",
          text: dm.assistantText,
          seq: dm.seq,
          createdAt: dm.createdAt,
        });
      }
    }
  }
  out.sort((a, b) => a.seq - b.seq || a.createdAt.localeCompare(b.createdAt));
  return out;
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "LOAD_START":
      return { ...state, isLoading: true, error: null };
    case "LOAD_SUCCESS":
      return { ...state, isLoading: false, messages: action.payload, error: null };
    case "LOAD_ERROR":
      return { ...state, isLoading: false, error: action.payload };
    case "SEND_START":
      return {
        ...state,
        messages: [...state.messages, { ...action.payload, status: "sending" }],
        isSending: true,
      };
    case "SEND_SUCCESS": {
      const { clientId, serverMsg } = action.payload;
      const msgs = state.messages.map((m) =>
        m.id === clientId
          ? { ...m, id: serverMsg.id, status: undefined as const, seq: serverMsg.seq, createdAt: serverMsg.createdAt }
          : m
      );
      return { ...state, messages: msgs, isSending: false };
    }
    case "SEND_ERROR": {
      const { clientId, error } = action.payload;
      const msgs = state.messages.map((m) =>
        m.id === clientId
          ? { ...m, status: "failed" as const, lastError: error }
          : m
      );
      return { ...state, messages: msgs, isSending: false };
    }
    case "RETRY_MESSAGE": {
      const { messageId } = action.payload;
      const msgs = state.messages.map((m) =>
        m.id === messageId ? { ...m, status: "sending" as const } : m
      );
      return { ...state, messages: msgs, isSending: true };
    }
    case "RETRY_MESSAGE_SUCCESS": {
      const { oldId, serverMsg } = action.payload;
      const msgs = state.messages.map((m) =>
        m.id === oldId
          ? {
              ...m,
              id: serverMsg.id,
              status: undefined as const,
              seq: serverMsg.seq,
              createdAt: serverMsg.createdAt,
              lastError: undefined,
            }
          : m
      );
      return { ...state, messages: msgs, isSending: false };
    }
    case "RETRY_MESSAGE_ERROR": {
      const { messageId, error } = action.payload;
      const msgs = state.messages.map((m) =>
        m.id === messageId
          ? { ...m, status: "failed" as const, lastError: error }
          : m
      );
      return { ...state, messages: msgs, isSending: false };
    }
    case "RETRY":
      return { ...state, error: null };
    case "UPDATE_ASSISTANT": {
      const { messageId, assistantText } = action.payload;
      const msgs = state.messages.map((m) =>
        m.id === messageId ? { ...m, assistantText } : m
      );
      return { ...state, messages: msgs };
    }
    default:
      return state;
  }
}

export function useChat() {
  const [state, dispatch] = useReducer(reducer, {
    messages: [],
    isLoading: true,
    error: null,
    isSending: false,
  });

  const loadHistory = useCallback(async () => {
    dispatch({ type: "LOAD_START" });
    try {
      const data = await fetchConversations(DEFAULT_USER, DEFAULT_CONVERSATION);
      const flat = flattenToDisplay(data.conversations);
      dispatch({ type: "LOAD_SUCCESS", payload: flat });
    } catch (e) {
      dispatch({
        type: "LOAD_ERROR",
        payload: e instanceof Error ? e.message : "Failed to load messages",
      });
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Poll for assistant replies when we have user messages awaiting response
  useEffect(() => {
    const awaitingReply = state.messages.some(
      (m) => m.role === "user" && !m.assistantText && m.status !== "sending" && m.status !== "failed"
    );
    if (!awaitingReply || state.isSending) return;
    const id = setInterval(loadHistory, 3000);
    return () => clearInterval(id);
  }, [loadHistory, state.messages, state.isSending]);

  const sendMessage = useCallback(
    async (text: string) => {
      const clientId = crypto.randomUUID();
      const optimistic: DisplayMessage = {
        id: clientId,
        role: "user",
        text,
        status: "sending",
        seq: state.messages.length + 1,
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: "SEND_START", payload: optimistic });
      try {
        const res = await postMessage({
          user_id: DEFAULT_USER,
          conversation_id: DEFAULT_CONVERSATION,
          text,
          client_message_id: clientId,
        });
        dispatch({
          type: "SEND_SUCCESS",
          payload: {
            clientId,
            serverMsg: {
              id: res.message_id,
              seq: res.seq,
              createdAt: res.created_at,
            },
          },
        });
      } catch (e) {
        dispatch({
          type: "SEND_ERROR",
          payload: {
            clientId,
            error: e instanceof Error ? e.message : "Failed to send",
          },
        });
      }
    },
    [state.messages.length]
  );

  const retry = useCallback(() => {
    dispatch({ type: "RETRY" });
    loadHistory();
  }, [loadHistory]);

  const retryMessage = useCallback(
    async (messageId: string) => {
      const msg = state.messages.find((m) => m.id === messageId && m.role === "user");
      if (!msg?.text) return;
      dispatch({ type: "RETRY_MESSAGE", payload: { messageId } });
      try {
        const res = await postMessage({
          user_id: DEFAULT_USER,
          conversation_id: DEFAULT_CONVERSATION,
          text: msg.text,
          client_message_id: crypto.randomUUID(),
        });
        dispatch({
          type: "RETRY_MESSAGE_SUCCESS",
          payload: {
            oldId: messageId,
            serverMsg: {
              id: res.message_id,
              seq: res.seq,
              createdAt: res.created_at,
            },
          },
        });
      } catch (e) {
        dispatch({
          type: "RETRY_MESSAGE_ERROR",
          payload: {
            messageId,
            error: e instanceof Error ? e.message : "Failed to send",
          },
        });
      }
    },
    [state.messages]
  );

  return {
    messages: state.messages,
    isLoading: state.isLoading,
    error: state.error,
    sendMessage,
    isSending: state.isSending,
    retry,
    retryMessage,
    userId: DEFAULT_USER,
    conversationId: DEFAULT_CONVERSATION,
  };
}
