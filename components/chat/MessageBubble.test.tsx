import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MessageBubble } from "./MessageBubble";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

describe("MessageBubble", () => {
  it("renders an assistant answer with grounded badge and citation pill", () => {
    render(
      <MessageBubble
        message={{
          id: "a1",
          role: "assistant",
          content: "The escalation policy pages the on-call lead.",
          grounded: true,
          citations: [
            { document_id: "d1", source_id: "s1", uri: "doc://1", title: "Handbook", page_number: 2 },
          ],
        }}
      />,
    );
    expect(screen.getByText(/escalation policy/i)).toBeInTheDocument();
    expect(screen.getByText(/grounded/i)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Handbook" });
    expect(link).toHaveAttribute("href", "/documents/d1");
  });

  it("renders a user message", () => {
    render(<MessageBubble message={{ id: "u1", role: "user", content: "hello there" }} />);
    expect(screen.getByText("hello there")).toBeInTheDocument();
  });

  it("renders an error message", () => {
    render(<MessageBubble message={{ id: "e1", role: "error", content: "Something went wrong" }} />);
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });
});
