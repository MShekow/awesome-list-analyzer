import './style.css';
import { browser } from 'wxt/browser';
import { readSettings, writeSettings } from '../../lib/settings';
import { validateTuning } from '../../lib/validate';

const input = document.getElementById('pat') as HTMLInputElement;
const status = document.getElementById('status') as HTMLElement;

const dead = document.getElementById('dead-display') as HTMLSelectElement;

const fields = {
  healthyMaxMonths: document.getElementById('healthy-months') as HTMLInputElement,
  agingMaxMonths: document.getElementById('aging-months') as HTMLInputElement,
  knownMinStars: document.getElementById('known-stars') as HTMLInputElement,
  popularMinStars: document.getElementById('popular-stars') as HTMLInputElement,
};
const labelToInput: Record<string, HTMLInputElement> = {
  'Healthy months': fields.healthyMaxMonths,
  'Aging months': fields.agingMaxMonths,
  'Known from (stars)': fields.knownMinStars,
  'Popular stars': fields.popularMinStars,
};
const tuningStatus = document.getElementById('tuning-status') as HTMLElement;

readSettings().then((s) => {
  input.value = s.pat ?? '';
  dead.value = s.deadDisplay;
  fields.healthyMaxMonths.value = String(s.health.healthyMaxMonths);
  fields.agingMaxMonths.value = String(s.health.agingMaxMonths);
  fields.knownMinStars.value = String(s.popularity.knownMinStars);
  fields.popularMinStars.value = String(s.popularity.popularMinStars);
});

document.getElementById('save-tuning')!.addEventListener('click', async () => {
  Object.values(fields).forEach((f) => f.removeAttribute('aria-invalid'));
  const result = validateTuning({
    healthyMaxMonths: fields.healthyMaxMonths.value,
    agingMaxMonths: fields.agingMaxMonths.value,
    knownMinStars: fields.knownMinStars.value,
    popularMinStars: fields.popularMinStars.value,
  });
  if ('field' in result) {
    labelToInput[result.field]?.setAttribute('aria-invalid', 'true');
    tuningStatus.textContent = result.message;
    return;
  }
  await writeSettings(result);
  tuningStatus.textContent = 'Saved';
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

dead.addEventListener('change', () => {
  writeSettings({ deadDisplay: dead.value as 'normal' | 'dimmed' | 'hidden' });
});

document.getElementById('save')!.addEventListener('click', async () => {
  const pat = input.value.trim();
  await writeSettings({ pat: pat || null });
  status.textContent = pat ? 'Saved' : 'Cleared';
});

document.getElementById('clear')!.addEventListener('click', async () => {
  await writeSettings({ pat: null });
  input.value = '';
  status.textContent = 'Cleared';
});
