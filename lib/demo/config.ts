export function parseDemoFlag(value: string | undefined): boolean {
  return value === "1" || value === "true";
}

export const IS_DEMO = parseDemoFlag(process.env.NEXT_PUBLIC_DEMO_MODE);

export const DEMO_STORAGE_KEY = "cb_demo_state_v1";
export const DEMO_STATE_VERSION = 1;
export const DEMO_LATENCY_MS = 250;

const IN_TEST = typeof process !== "undefined" && Boolean(process.env?.VITEST);

export function delay(ms: number = DEMO_LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, IN_TEST ? 0 : ms));
}
