import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CitationPills } from "./CitationPills";
import type { Citation } from "@/lib/types";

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

const cite = (overrides: Partial<Citation> = {}): Citation => ({
  document_id: "d1",
  source_id: "s1",
  uri: "doc://1",
  title: "Handbook",
  page_number: null,
  ...overrides,
});

describe("CitationPills", () => {
  it("renders a link with the citation title", () => {
    render(<CitationPills citations={[cite({ title: "Handbook", document_id: "d1" })]} />);
    const link = screen.getByRole("link", { name: "Handbook" });
    expect(link).toHaveAttribute("href", "/documents/d1");
  });

  it("falls back to uri when title is null", () => {
    render(<CitationPills citations={[cite({ title: null, uri: "doc://x", document_id: "d1" })]} />);
    expect(screen.getByRole("link", { name: "doc://x" })).toBeInTheDocument();
  });

  it("falls back to 'Source' when title and uri are null", () => {
    render(<CitationPills citations={[cite({ title: null, uri: null, document_id: "d1" })]} />);
    expect(screen.getByRole("link", { name: "Source" })).toBeInTheDocument();
  });

  it("truncates labels longer than 32 chars", () => {
    const long = "A".repeat(40);
    render(<CitationPills citations={[cite({ title: long })]} />);
    expect(screen.getByRole("link").textContent).toBe("A".repeat(32) + "…");
  });

  it("renders a span (not a link) when document_id is null", () => {
    render(<CitationPills citations={[cite({ document_id: null, title: "No ID" })]} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("No ID")).toBeInTheDocument();
  });

  it("deduplicates citations with the same document_id", () => {
    render(
      <CitationPills
        citations={[
          cite({ document_id: "d1", title: "Doc One" }),
          cite({ document_id: "d1", title: "Doc One" }),
        ]}
      />,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("shows all pills when there are 3 or fewer", () => {
    const citations = [
      cite({ document_id: "d1", title: "One" }),
      cite({ document_id: "d2", title: "Two" }),
      cite({ document_id: "d3", title: "Three" }),
    ];
    render(<CitationPills citations={citations} />);
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("collapses to 3 and shows +N more button when there are more than 3", () => {
    const citations = [
      cite({ document_id: "d1", title: "One" }),
      cite({ document_id: "d2", title: "Two" }),
      cite({ document_id: "d3", title: "Three" }),
      cite({ document_id: "d4", title: "Four" }),
      cite({ document_id: "d5", title: "Five" }),
    ];
    render(<CitationPills citations={citations} />);
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "+2 more" })).toBeInTheDocument();
  });

  it("expands all pills when +N more is clicked", async () => {
    const user = userEvent.setup();
    const citations = [
      cite({ document_id: "d1", title: "One" }),
      cite({ document_id: "d2", title: "Two" }),
      cite({ document_id: "d3", title: "Three" }),
      cite({ document_id: "d4", title: "Four" }),
    ];
    render(<CitationPills citations={citations} />);
    await user.click(screen.getByRole("button", { name: "+1 more" }));
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
