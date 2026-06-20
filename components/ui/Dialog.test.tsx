import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialog } from "./Dialog";

describe("Dialog", () => {
  it("does not render content when closed", () => {
    render(<Dialog open={false} onClose={() => {}} title="T">body</Dialog>);
    expect(screen.queryByText("body")).not.toBeInTheDocument();
  });
  it("renders title/content when open and closes on the close button", async () => {
    const onClose = vi.fn();
    render(<Dialog open onClose={onClose} title="My Dialog">body</Dialog>);
    expect(screen.getByText("My Dialog")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
