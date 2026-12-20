/**
 * Safe localStorage helpers. localStorage can throw (blocked cookies, private mode, quota,
 * sandboxed iframes, SSR) — every function swallows errors and falls back to an in-memory map,
 * so callers never need their own try/catch.
 */
export const STORAGE_PREFIX = 'mindorio:';

const memory = new Map<string, string>();

function getStore(): Storage | null {
  try {
    if (typeof globalThis.localStorage === 'undefined') return null;
    return globalThis.localStorage;
  } catch {
    return null; // accessing localStorage itself can throw a SecurityError
  }
}

export function storageGet(key: string): string | null {
  const k = STORAGE_PREFIX + key;
  try {
    const store = getStore();
    if (store) return store.getItem(k);
  } catch {
    /* fall through to memory */
  }
  return memory.get(k) ?? null;
}

/** Returns true when the value reached persistent storage. */
export function storageSet(key: string, value: string): boolean {
  const k = STORAGE_PREFIX + key;
  memory.set(k, value);
  try {
    const store = getStore();
    if (!store) return false;
    store.setItem(k, value);
    return true;
  } catch {
    return false;
  }
}

export function storageRemove(key: string): void {
  const k = STORAGE_PREFIX + key;
  memory.delete(k);
  try {
    getStore()?.removeItem(k);
  } catch {
    /* ignore */
  }
}

export function storageGetJSON<T>(key: string, fallback: T): T {
  const raw = storageGet(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function storageSetJSON(key: string, value: unknown): boolean {
  try {
    return storageSet(key, JSON.stringify(value));
  } catch {
    return false;
  }
}
