/** Persistent key/value storage (web: localStorage, mobile: AsyncStorage). Sync or async. */
export interface KeyValueStorage {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
  removeItem(key: string): void | Promise<void>;
}

/** App visibility (web: visibilitychange, mobile: AppState). Returns an unsubscribe function. */
export interface Lifecycle {
  onForeground(cb: () => void): () => void;
  onBackground(cb: () => void): () => void;
}

export interface Online {
  isOnline(): boolean;
}

/** Timers, injectable for tests. */
export interface Timers {
  now(): number;
  setTimeout(cb: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
  setInterval(cb: () => void, ms: number): unknown;
  clearInterval(handle: unknown): void;
  random(): number;
}

export const realTimers: Timers = {
  now: () => Date.now(),
  setTimeout: (cb, ms) => setTimeout(cb, ms),
  clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
  setInterval: (cb, ms) => setInterval(cb, ms),
  clearInterval: (h) => clearInterval(h as ReturnType<typeof setInterval>),
  random: () => Math.random(),
};
