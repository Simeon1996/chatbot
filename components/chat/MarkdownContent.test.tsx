import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MarkdownContent } from "./MarkdownContent";

describe("MarkdownContent", () => {
  it("renders headings, emphasis, lists, code, and links", () => {
    render(
      <MarkdownContent
        content={[
          "## Summary",
          "",
          "Use **strong text** and `inline code`.",
          "",
          "- First item",
          "- [Docs](/documents/doc_1)",
          "",
          "```ts",
          "const ok = true;",
          "```",
        ].join("\n")}
      />,
    );

    expect(screen.getByRole("heading", { name: "Summary" })).toBeInTheDocument();
    expect(screen.getByText("strong text").tagName).toBe("STRONG");
    expect(screen.getByText("inline code").tagName).toBe("CODE");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute(
      "href",
      "/documents/doc_1",
    );
    expect(within(screen.getByText(/const ok/).closest("pre")!).getByText(/const ok/)).toBeInTheDocument();
  });
});
