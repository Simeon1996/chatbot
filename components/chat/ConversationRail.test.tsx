import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConversationRail } from "./ConversationRail";
import type { ConversationSummary } from "@/lib/types";

const convs: ConversationSummary[] = [
  { conversation_id: "c1", title: "Escalation policy", created_at: "", updated_at: new Date().toISOString(), message_count: 4, selected_source_ids: [], sources: [] },
  { conversation_id: "c2", title: "Onboarding", created_at: "", updated_at: new Date().toISOString(), message_count: 2, selected_source_ids: [], sources: [] },
];

describe("ConversationRail", () => {
  it("renders conversations and fires onSelect", async () => {
    const onSelect = vi.fn();
    render(<ConversationRail conversations={convs} activeId="c1" isLoading={false} onNew={() => {}} onSelect={onSelect} />);
    expect(screen.getByText("Escalation policy")).toBeInTheDocument();
    await userEvent.click(screen.getByText("Onboarding"));
    expect(onSelect).toHaveBeenCalledWith("c2");
  });

  it("fires onNew and shows empty state", async () => {
    const onNew = vi.fn();
    render(<ConversationRail conversations={[]} activeId={null} isLoading={false} onNew={onNew} onSelect={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: /new chat/i }));
    expect(onNew).toHaveBeenCalled();
    expect(screen.getByText(/no conversations yet/i)).toBeInTheDocument();
  });
});
