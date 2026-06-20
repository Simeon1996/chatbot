import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithClient } from "@/test/utils";
import { HealthDot } from "./HealthDot";

afterEach(() => vi.restoreAllMocks());

describe("HealthDot", () => {
  it("shows connected when health resolves", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ status: "ok", registered_source_types: [] }),
      }),
    );
    renderWithClient(<HealthDot />);
    await waitFor(() => expect(screen.getByText(/connected/i)).toBeInTheDocument());
  });
  it("shows offline when health fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    renderWithClient(<HealthDot />);
    await waitFor(() => expect(screen.getByText(/offline/i)).toBeInTheDocument());
  });
});
