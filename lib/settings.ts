import { browser } from 'wxt/browser';
import { normalizeHiding } from './hiding';
import { DEFAULT_SETTINGS, SETTINGS_KEY, type Settings } from './messages';

export async function readSettings(): Promise<Settings> {
  const stored = (await browser.storage.local.get(SETTINGS_KEY))[SETTINGS_KEY] as Partial<Settings> | undefined;
  const merged = { ...DEFAULT_SETTINGS, ...stored };
  const h = merged.health as Partial<Settings['health']> | undefined;
  const t = merged.popularity as Partial<Settings['popularity']> | undefined;
  if (typeof h?.healthyMaxDays !== 'number' || typeof h?.agingMaxDays !== 'number') merged.health = DEFAULT_SETTINGS.health;
  if (!Array.isArray(t?.thresholds) || t.thresholds.length !== 4) merged.popularity = DEFAULT_SETTINGS.popularity;
  merged.hiding = normalizeHiding(merged.hiding);
  if (typeof merged.hidingAppliesToToplist !== 'boolean') merged.hidingAppliesToToplist = false;
  if (typeof merged.cacheHours !== 'number' || !Number.isFinite(merged.cacheHours) || merged.cacheHours < 0) {
    merged.cacheHours = DEFAULT_SETTINGS.cacheHours;
  }
  return merged;
}

export async function writeSettings(patch: Partial<Settings>): Promise<void> {
  const next = { ...(await readSettings()), ...patch };
  await browser.storage.local.set({ [SETTINGS_KEY]: next });
}
