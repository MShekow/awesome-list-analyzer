import './style.css';
import { browser } from 'wxt/browser';
import { readSettings, writeSettings } from '../../lib/settings';
import type { HideMode } from '../../lib/messages';
import { createCache } from '../../lib/cache';
import { HEALTH_LABELS, STAR_LABELS, validateCacheHours, validateTuning } from '../../lib/validate';

const input = document.getElementById('pat') as HTMLInputElement;
const status = document.getElementById('status') as HTMLElement;

const sel = (id: string) => document.getElementById(id) as HTMLSelectElement;
const hideHealthMode = sel('hide-health-mode');
const hideHealthLevel = sel('hide-health-level');
const hidePopMode = sel('hide-pop-mode');
const hidePopLevel = sel('hide-pop-level');
const hideNaMode = sel('hide-na-mode');

const HEALTH_ROWS = ['Healthy', 'Aging', 'Dead'];
const STAR_ROWS = ['★', '★★', '★★★', '★★★★', '★★★★★'];

type Band = { inputs: HTMLInputElement[]; lowers: HTMLElement[] };

function buildBand(container: HTMLElement, names: string[], labels: readonly string[]): Band {
  const band: Band = { inputs: [], lowers: [] };
  names.forEach((name, i) => {
    const row = document.createElement('div');
    row.className = 'level';
    const n = document.createElement('span');
    n.textContent = name;
    const lower = document.createElement('span');
    lower.className = 'lower';
    row.append(n, lower);
    band.lowers.push(lower);
    if (i < labels.length) {
      const dash = document.createElement('span');
      dash.textContent = 'to';
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.min = '1';
      inp.step = '1';
      inp.setAttribute('aria-label', labels[i]!);
      inp.addEventListener('input', () => updateLowers(band));
      band.inputs.push(inp);
      row.append(dash, inp);
    } else {
      const above = document.createElement('span');
      above.className = 'above';
      row.append(above);
    }
    container.append(row);
  });
  return band;
}

const parse = (v: string) => (/^\s*\d+\s*$/.test(v) ? Number(v) : null);

function updateLowers(band: Band) {
  const f = (n: number) => n.toLocaleString('en-US');
  const uppers = band.inputs.map((i) => parse(i.value));
  band.lowers.forEach((lower, i) => {
    const prev = i === 0 ? -1 : uppers[i - 1];
    const text = prev == null ? '—' : f(prev + 1);
    if (i < uppers.length) lower.textContent = text;
    else {
      lower.textContent = '';
      lower.parentElement!.querySelector('.above')!.textContent = prev == null ? 'above —' : `above ${f(prev)}`;
    }
  });
}

const healthBand = buildBand(document.getElementById('health-rows')!, HEALTH_ROWS, HEALTH_LABELS);
const starBand = buildBand(document.getElementById('star-rows')!, STAR_ROWS, STAR_LABELS);
const hideToplist = document.getElementById('hide-toplist') as HTMLInputElement;
const showCounts = document.getElementById('show-star-counts') as HTMLInputElement;
const allInputs = [...healthBand.inputs, ...starBand.inputs];
const labelToInput: Record<string, HTMLInputElement> = {};
[...HEALTH_LABELS, ...STAR_LABELS].forEach((l, i) => (labelToInput[l] = allInputs[i]!));
const tuningStatus = document.getElementById('tuning-status') as HTMLElement;

function syncLevels() {
  for (const [mode, level] of [[hideHealthMode, hideHealthLevel], [hidePopMode, hidePopLevel]] as const) {
    level.disabled = mode.value === 'show';
    level.parentElement!.title = level.disabled ? 'Choose Dim or Hide to pick a level. While this rule is set to Show, it does nothing.' : '';
  }
}

readSettings().then((s) => {
  input.value = s.pat ?? '';
  hideHealthMode.value = s.hiding.health.mode;
  hideHealthLevel.value = s.hiding.health.from;
  hidePopMode.value = s.hiding.popularity.mode;
  hidePopLevel.value = String(s.hiding.popularity.upTo);
  hideNaMode.value = s.hiding.notAnalyzed.mode;
  syncLevels();
  healthBand.inputs[0]!.value = String(s.health.healthyMaxDays);
  healthBand.inputs[1]!.value = String(s.health.agingMaxDays);
  starBand.inputs.forEach((inp, i) => (inp.value = String(s.popularity.thresholds[i]! - 1)));
  showCounts.checked = s.showStarCounts;
  hideToplist.checked = s.hidingAppliesToToplist;
  cacheHours.value = String(s.cacheHours);
  updateLowers(healthBand);
  updateLowers(starBand);
});

document.getElementById('save-tuning')!.addEventListener('click', async () => {
  allInputs.forEach((f) => f.removeAttribute('aria-invalid'));
  const result = validateTuning({
    healthyMaxDays: healthBand.inputs[0]!.value,
    agingMaxDays: healthBand.inputs[1]!.value,
    starUppers: starBand.inputs.map((i) => i.value),
  });
  if ('field' in result) {
    labelToInput[result.field]?.setAttribute('aria-invalid', 'true');
    tuningStatus.textContent = result.message;
    return;
  }
  await writeSettings(result);
  tuningStatus.textContent = 'Saved';
});

const cacheHours = document.getElementById('cache-hours') as HTMLInputElement;
const cacheStatus = document.getElementById('cache-status') as HTMLElement;
document.getElementById('save-cache')!.addEventListener('click', async () => {
  cacheHours.removeAttribute('aria-invalid');
  const result = validateCacheHours(cacheHours.value);
  if ('message' in result) {
    cacheHours.setAttribute('aria-invalid', 'true');
    cacheStatus.textContent = result.message;
    return;
  }
  await writeSettings({ cacheHours: result.hours });
  cacheStatus.textContent = 'Saved';
});
document.getElementById('clear-cache')!.addEventListener('click', async () => {
  try {
    await createCache(browser.storage.local as any).clear();
    cacheStatus.textContent = 'Cache cleared';
  } catch {
    cacheStatus.textContent = 'Could not clear the cache';
  }
});

const ORIGINS = ['https://api.github.com/*'];
const accessStatus = document.getElementById('access-status') as HTMLElement;
const showAccess = (on: boolean) => {
  accessStatus.textContent = on ? 'api.github.com access: on' : 'api.github.com access: off';
  accessStatus.classList.toggle('on', on);
};
browser.permissions.contains({ origins: ORIGINS }).then(showAccess, () => showAccess(false));
document.getElementById('grant-access')!.addEventListener('click', () => {
  browser.permissions.request({ origins: ORIGINS }).then(showAccess, () => showAccess(false));
});

hideToplist.addEventListener('change', () => {
  writeSettings({ hidingAppliesToToplist: hideToplist.checked });
});

showCounts.addEventListener('change', () => {
  writeSettings({ showStarCounts: showCounts.checked });
});

const saveHiding = () => {
  syncLevels();
  writeSettings({
    hiding: {
      health: { mode: hideHealthMode.value as HideMode, from: hideHealthLevel.value as 'aging' | 'dead' },
      popularity: { mode: hidePopMode.value as HideMode, upTo: Number(hidePopLevel.value) as 1 | 2 | 3 | 4 },
      notAnalyzed: { mode: hideNaMode.value as HideMode },
    },
  });
};
[hideHealthMode, hideHealthLevel, hidePopMode, hidePopLevel, hideNaMode].forEach((e) =>
  e.addEventListener('change', saveHiding));

const saveButton = document.getElementById('save') as HTMLButtonElement;
saveButton.addEventListener('click', async () => {
  const pat = input.value.trim();
  await writeSettings({ pat: pat || null });
  status.textContent = pat ? 'Saved' : 'Cleared';
});
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    saveButton.click();
  }
});

document.getElementById('clear')!.addEventListener('click', async () => {
  await writeSettings({ pat: null });
  input.value = '';
  status.textContent = 'Cleared';
});
