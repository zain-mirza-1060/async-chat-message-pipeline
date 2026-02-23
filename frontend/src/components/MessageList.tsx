"use client";

import { useEffect, useRef } from "react";
import { MessageBubble } from "./MessageBubble";
import type { DisplayMessage } from "@/lib/types";

interface MessageListProps {
  messages: DisplayMessage[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onRetryMessage?: (messageId: string) => void;
}

export function MessageList({
  messages,
  isLoading,
  error,
  onRetry,
  onRetryMessage,
}: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-8">
        <p className="text-red-600">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-[var(--accent)]" />
        <p className="text-gray-500">Loading messages...</p>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div
        className="flex flex-1 flex-col items-center justify-center p-8 text-center"
        role="log"
        aria-live="polite"
      >
        <p className="text-gray-500">
          Hello! I&apos;m Amelia, your legal assistant. I can review documents,
          extract information, do legal research, draft short documents and more.
        </p>
        <p className="mt-2 text-sm text-gray-400">
          Drag and drop files or type a message below to get started.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className="flex min-h-0 flex-1 flex-col overflow-y-auto py-4"
      role="log"
      aria-live="polite"
      aria-label="Chat messages"
    >
      {messages.map((msg) => (
        <MessageBubble
          key={msg.id}
          message={msg}
          onRetry={msg.role === "user" ? onRetryMessage : undefined}
        />
      ))}
    </div>
  );
}
