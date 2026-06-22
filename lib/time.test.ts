import { describe, it, expect } from "vitest";
import { relativeTime } from "./time";

const now = new Date("2026-06-22T12:00:00Z");

describe("relativeTime", () => {
  it("returns 'just now' under a minute", () => {
    expect(relativeTime("2026-06-22T11:59:30Z", now)).toBe("just now");
  });
  it("returns minutes", () => {
    expect(relativeTime("2026-06-22T11:45:00Z", now)).toBe("15m");
  });
  it("returns hours", () => {
    expect(relativeTime("2026-06-22T09:00:00Z", now)).toBe("3h");
  });
  it("returns days", () => {
    expect(relativeTime("2026-06-20T12:00:00Z", now)).toBe("2d");
  });
});
