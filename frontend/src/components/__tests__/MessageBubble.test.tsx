import { render, screen } from "@testing-library/react";
import { MessageBubble } from "../MessageBubble";
import type { DisplayMessage } from "@/lib/types";

describe("MessageBubble", () => {
  it("renders user message", () => {
    const message: DisplayMessage = {
      id: "1",
      role: "user",
      text: "Hello",
      seq: 1,
      createdAt: "2024-01-01T00:00:00Z",
    };
    render(<MessageBubble message={message} />);
    expect(screen.getByText("Hello")).toBeInTheDocument();
  });

  it("renders assistant message", () => {
    const message: DisplayMessage = {
      id: "2",
      role: "assistant",
      text: "Hi there!",
      seq: 1,
      createdAt: "2024-01-01T00:00:00Z",
    };
    render(<MessageBubble message={message} />);
    expect(screen.getByText("Hi there!")).toBeInTheDocument();
  });

  it("shows sending status", () => {
    const message: DisplayMessage = {
      id: "3",
      role: "user",
      text: "Test",
      status: "sending",
      seq: 1,
      createdAt: "2024-01-01T00:00:00Z",
    };
    render(<MessageBubble message={message} />);
    expect(screen.getByText("Sending...")).toBeInTheDocument();
  });

  it("shows retry button when failed", () => {
    const message: DisplayMessage = {
      id: "4",
      role: "user",
      text: "Failed msg",
      status: "failed",
      lastError: "Network error",
      seq: 1,
      createdAt: "2024-01-01T00:00:00Z",
    };
    const onRetry = vi.fn();
    render(<MessageBubble message={message} onRetry={onRetry} />);
    const retryBtn = screen.getByRole("button", { name: /retry/i });
    expect(retryBtn).toBeInTheDocument();
    retryBtn.click();
    expect(onRetry).toHaveBeenCalledWith("4");
  });
});
