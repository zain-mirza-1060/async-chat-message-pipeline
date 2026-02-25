import { render, screen, fireEvent } from "@testing-library/react";
import { Composer } from "../Composer";

describe("Composer", () => {
  it("renders with placeholder", () => {
    const onSend = vi.fn();
    render(<Composer onSend={onSend} placeholder="Type here" />);
    expect(screen.getByPlaceholderText("Type here")).toBeInTheDocument();
  });

  it("calls onSend when submit button clicked", async () => {
    const onSend = vi.fn().mockResolvedValue(undefined);
    render(<Composer onSend={onSend} />);
    const input = screen.getByRole("textbox", { name: /message input/i });
    fireEvent.change(input, { target: { value: "Hello" } });
    const sendBtn = screen.getByRole("button", { name: /send message/i });
    fireEvent.click(sendBtn);
    expect(onSend).toHaveBeenCalledWith("Hello");
  });

  it("does not send when empty", () => {
    const onSend = vi.fn();
    render(<Composer onSend={onSend} />);
    const sendBtn = screen.getByRole("button", { name: /send message/i });
    expect(sendBtn).toBeDisabled();
  });

  it("is disabled when disabled prop is true", () => {
    const onSend = vi.fn();
    render(<Composer onSend={onSend} disabled />);
    expect(screen.getByRole("textbox")).toBeDisabled();
  });
});
