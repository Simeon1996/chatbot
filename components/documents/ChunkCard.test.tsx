import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChunkCard } from "./ChunkCard";

describe("ChunkCard", () => {
  it("renders the chunk index and text", () => {
    render(
      <ChunkCard
        chunk={{
          id: "c1", tenant_id: "t", source_id: "s", document_id: "d",
          chunk_index: 3, text: "Critical incidents page the on-call lead.", metadata: {},
        }}
      />,
    );
    expect(screen.getByText("#3")).toBeInTheDocument();
    expect(screen.getByText(/critical incidents/i)).toBeInTheDocument();
  });
});
