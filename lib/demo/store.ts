import { DEMO_STATE_VERSION, DEMO_STORAGE_KEY } from "./config";
import { buildSeedState, type DemoState } from "./seed";

let cache: DemoState | null = null;

function persist(): void {
  if (typeof window === "undefined" || !cache) return;
  window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(cache));
}

function load(): DemoState {
  if (cache) return cache;
  if (typeof window === "undefined") {
    cache = buildSeedState();
    return cache;
  }
  const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed && parsed.version === DEMO_STATE_VERSION) {
        cache = parsed;
        return cache;
      }
    } catch {
      // fall through to reseed
    }
  }
  cache = buildSeedState();
  persist();
  return cache;
}

export function getState(): DemoState {
  return load();
}

export function update(mut: (state: DemoState) => void): void {
  const state = load();
  mut(state);
  persist();
}

export function resetDemo(): void {
  cache = buildSeedState();
  persist();
}

export function resetCache(): void {
  cache = null;
}
