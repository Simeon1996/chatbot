import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "./Badge";

describe("Badge", () => {
  it("renders the label", () => {
    render(<Badge tone="good">grounded</Badge>);
    expect(screen.getByText("grounded")).toBeInTheDocument();
  });
});
