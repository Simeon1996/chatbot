import { describe, it, expect } from "vitest";
import { parseDemoFlag, DEMO_STATE_VERSION, DEMO_STORAGE_KEY, delay } from "./config";

describe("demo config", () => {
  it("treats '1' and 'true' as enabled, everything else as disabled", () => {
    expect(parseDemoFlag("1")).toBe(true);
    expect(parseDemoFlag("true")).toBe(true);
    expect(parseDemoFlag("0")).toBe(false);
    expect(parseDemoFlag("")).toBe(false);
    expect(parseDemoFlag(undefined)).toBe(false);
  });

  it("exposes stable storage constants", () => {
    expect(DEMO_STORAGE_KEY).toBe("cb_demo_state_v1");
    expect(DEMO_STATE_VERSION).toBe(1);
  });

  it("delay resolves immediately in tests", async () => {
    const start = Date.now();
    await delay(5000);
    expect(Date.now() - start).toBeLessThan(200);
  });
});
