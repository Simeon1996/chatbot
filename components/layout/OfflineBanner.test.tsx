import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithClient } from "@/test/utils";
import { OfflineBanner } from "./OfflineBanner";

afterEach(() => vi.restoreAllMocks());

describe("OfflineBanner", () => {
  it("shows a banner when health fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    renderWithClient(<OfflineBanner />);
    await waitFor(() =>
      expect(screen.getByText(/can't reach the backend/i)).toBeInTheDocument(),
    );
  });

  it("renders nothing when health is ok", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ status: "ok", registered_source_types: [] }),
      }),
    );
    const { container } = renderWithClient(<OfflineBanner />);
    await waitFor(() => expect(container).toBeTruthy());
    expect(screen.queryByText(/can't reach the backend/i)).not.toBeInTheDocument();
  });
});
