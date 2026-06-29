import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { RawDocumentContent } from "./RawDocumentContent";
import type { DocumentContentBlob } from "@/lib/types";

describe("RawDocumentContent open link", () => {
  beforeEach(() => {
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => "blob:demo-object-url"),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  function content(): DocumentContentBlob {
    return {
      blob: new Blob(["# Hi"], { type: "text/markdown" }),
      contentType: "text/markdown",
      filename: "hi.md",
    };
  }

  it("uses the in-memory object URL when no contentUrl is provided", async () => {
    render(<RawDocumentContent content={content()} />);
    const link = await screen.findByRole("link", { name: "Open" });
    expect(link).toHaveAttribute("href", "blob:demo-object-url");
  });

  it("uses the provided contentUrl when given", async () => {
    render(<RawDocumentContent content={content()} contentUrl="/documents/x/content" />);
    const link = await screen.findByRole("link", { name: "Open" });
    expect(link).toHaveAttribute("href", "/documents/x/content");
  });
});
