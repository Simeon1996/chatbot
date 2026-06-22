import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SourceSelector } from "./SourceSelector";
import type { Source } from "@/lib/types";

const sources: Source[] = [
  { id: "s1", tenant_id: "t", name: "Handbook", source_type: "local_path", config: {}, sync_policy_id: null, enabled: true, created_at: "", updated_at: "", sync_policy: null },
  { id: "s2", tenant_id: "t", name: "Wiki", source_type: "url", config: {}, sync_policy_id: null, enabled: true, created_at: "", updated_at: "", sync_policy: null },
];

describe("SourceSelector", () => {
  it("shows All sources when nothing selected and toggles on click", async () => {
    const onToggle = vi.fn();
    render(<SourceSelector sources={sources} selected={[]} onToggle={onToggle} />);
    expect(screen.getByRole("button", { name: /all sources/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /all sources/i }));
    await userEvent.click(screen.getByText("Handbook"));
    expect(onToggle).toHaveBeenCalledWith("s1");
  });

  it("summarizes the selected count", () => {
    render(<SourceSelector sources={sources} selected={["s1", "s2"]} onToggle={() => {}} />);
    expect(screen.getByRole("button", { name: /2 sources/i })).toBeInTheDocument();
  });
});
