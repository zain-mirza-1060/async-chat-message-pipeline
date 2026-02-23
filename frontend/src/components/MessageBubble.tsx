import type { DisplayMessage } from "@/lib/types";

interface MessageBubbleProps {
  message: DisplayMessage;
  onRetry?: (messageId: string) => void;
}

export function MessageBubble({ message, onRetry }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const isFailed = message.status === "failed";

  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"} px-4 py-2`}
    >
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
          isUser
            ? "bg-[var(--accent)] text-white"
            : "bg-[var(--bubble-bg)] text-gray-800"
        } ${isFailed ? "ring-2 ring-red-400" : ""}`}
      >
        <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
          {message.text}
        </p>
        {isFailed && message.lastError && (
          <p className="mt-1 text-xs text-red-200">{message.lastError}</p>
        )}
        {message.status === "sending" && (
          <span className="mt-1 block text-xs opacity-75">Sending...</span>
        )}
        {isFailed && onRetry && (
          <button
            type="button"
            onClick={() => onRetry(message.id)}
            className="mt-2 rounded px-2 py-1 text-xs underline hover:no-underline"
            aria-label="Retry sending message"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
