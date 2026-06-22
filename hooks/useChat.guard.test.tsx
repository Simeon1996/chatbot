import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useChat } from "./useChat";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useChat generation guard", () => {
  it("drops a chat response that resolves after the conversation switches", async () => {
    let resolveChat: (v: unknown) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveChat = resolve;
          }),
      ),
    );

    const { result, rerender } = renderHook(
      ({ id, detail }) => useChat(id, detail),
      { wrapper, initialProps: { id: null as string | null, detail: undefined as never } },
    );

    act(() => result.current.send("hi", []));
    expect(result.current.state.messages).toHaveLength(2); // user + pending

    // Switch to an existing conversation mid-flight (bumps generation via hydration)
    rerender({
      id: "c5",
      detail: {
        conversation_id: "c5", title: "t", created_at: "", updated_at: "",
        message_count: 1, selected_source_ids: [], sources: [],
        messages: [{ id: "m1", role: "user", content: "old", created_at: "", metadata: {} }],
      } as never,
    });
    await waitFor(() => expect(result.current.state.conversationId).toBe("c5"));

    // Now resolve the stale request — it must NOT append to the c5 thread
    await act(async () => {
      resolveChat({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({ conversation_id: "cNEW", answer: "stale", citations: [], grounded: false }),
      });
      await new Promise((r) => setTimeout(r, 0));
    });

    await waitFor(() => {
      expect(result.current.state.conversationId).toBe("c5");
    });
    expect(
      result.current.state.messages.some((m) => "content" in m && m.content === "stale"),
    ).toBe(false);
  });
});
