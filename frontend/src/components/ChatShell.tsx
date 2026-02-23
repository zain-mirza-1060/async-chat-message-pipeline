"use client";

import { MessageList } from "./MessageList";
import { Composer } from "./Composer";
import { useChat } from "@/lib/useChat";

export function ChatShell() {
  const {
    messages,
    isLoading,
    error,
    sendMessage,
    isSending,
    retry,
    retryMessage,
  } = useChat();

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-pink-200 to-pink-300"
            aria-hidden
          />
          <div>
            <h1 className="font-semibold text-gray-900">Amelia</h1>
            <p className="text-sm text-gray-500">Legal Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            aria-label="Information"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
          <button
            type="button"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            aria-label="Volume"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          </button>
        </div>
      </header>

      {/* Message area */}
      <div className="flex-1 overflow-y-auto">
        <MessageList
          messages={messages}
          isLoading={isLoading}
          error={error}
          onRetry={retry}
          onRetryMessage={retryMessage}
        />
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t border-gray-200 bg-white p-4">
        <Composer
          onSend={sendMessage}
          disabled={isSending}
          placeholder="Type, talk, or pick from the request gallery"
        />
      </div>
    </div>
  );
}
