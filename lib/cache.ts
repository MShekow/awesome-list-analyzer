export type StorageLike = {
  get(keys: string[] | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string[]): Promise<void>;
};

export type CacheKind = 'repo' | 'contributors';

const PREFIX = 'ala:cache:';
const storageKey = (kind: CacheKind, repo: string) => `${PREFIX}${kind}:${repo}`;

export function createCache(storage: StorageLike, now: () => number = Date.now) {
  async function get<T>(kind: CacheKind, keys: string[], maxAgeMs: number): Promise<Map<string, T>> {
    const out = new Map<string, T>();
    if (keys.length === 0) return out;
    const stored = await storage.get(keys.map((k) => storageKey(kind, k)));
    const t = now();
    for (const k of keys) {
      const e = stored[storageKey(kind, k)] as { at?: unknown; value?: unknown } | undefined;
      if (e && typeof e.at === 'number' && e.value !== undefined && t - e.at < maxAgeMs) out.set(k, e.value as T);
    }
    return out;
  }

  async function set<T>(kind: CacheKind, entries: Array<[string, T]>): Promise<void> {
    if (entries.length === 0) return;
    const at = now();
    const items: Record<string, unknown> = {};
    for (const [k, value] of entries) items[storageKey(kind, k)] = { at, value };
    await storage.set(items);
  }

  async function clear(): Promise<void> {
    const all = await storage.get(null);
    const keys = Object.keys(all).filter((k) => k.startsWith(PREFIX));
    if (keys.length) await storage.remove(keys);
  }

  return { get, set, clear };
}

export type Cache = ReturnType<typeof createCache>;
