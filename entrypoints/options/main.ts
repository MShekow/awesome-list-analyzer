import { readSettings, writeSettings } from '../../lib/settings';

const input = document.getElementById('pat') as HTMLInputElement;
const status = document.getElementById('status') as HTMLElement;

readSettings().then((s) => { input.value = s.pat ?? ''; });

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
