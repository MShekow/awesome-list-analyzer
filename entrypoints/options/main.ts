import { readSettings, writeSettings } from '../../lib/settings';

const input = document.getElementById('pat') as HTMLInputElement;
const status = document.getElementById('status') as HTMLElement;

const dead = document.getElementById('dead-display') as HTMLSelectElement;

readSettings().then((s) => { input.value = s.pat ?? ''; dead.value = s.deadDisplay; });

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
