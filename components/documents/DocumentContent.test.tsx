import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { DocumentContent } from "./DocumentContent";

describe("DocumentContent", () => {
  it("renders reconstructed document text in chunk order", () => {
    render(
      <DocumentContent
        chunks={[
          {
            id: "c2",
            tenant_id: "t",
            source_id: "s",
            document_id: "d",
            chunk_index: 1,
            text: "Second paragraph.",
            metadata: {},
          },
          {
            id: "c1",
            tenant_id: "t",
            source_id: "s",
            document_id: "d",
            chunk_index: 0,
            text: "First paragraph.",
            metadata: {
              title: "Runbook",
              uri: "file:///docs/runbook.md",
              mime_type: "text/markdown",
              raw_object: { uri: "s3://chatbot-raw-files/raw/doc" },
            },
          },
        ]}
      />,
    );

    expect(screen.getByRole("heading", { name: "Runbook" })).toBeInTheDocument();
    expect(screen.getByText("file:///docs/runbook.md")).toBeInTheDocument();
    expect(screen.getByText("Raw object metadata present")).toBeInTheDocument();
    expect(screen.getByText(/First paragraph\.\s+Second paragraph\./)).toBeInTheDocument();
  });
});
