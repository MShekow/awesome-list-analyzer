import { isRunning, onRunState, runOnPage } from './page';

const TIP =
  'Analyze repo health. From the Awesome-List Analyzer extension. Click to check every GitHub repo linked in this README. The extension marks each one with its health and popularity. Your original links stay on the page.';

export function injectButton(doc: Document = document): HTMLButtonElement | null {
  const readme = doc.querySelector('#readme');
  if (!readme) return null;
  const existing = doc.querySelector<HTMLButtonElement>('button[data-ala="button"]');
  if (existing) return existing;
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.setAttribute('data-ala', 'button');
  btn.className = 'ala-button';
  btn.title = 'Analyze repo health';
  const tip = doc.createElement('span');
  tip.id = 'ala-button-tip';
  tip.hidden = true;
  tip.setAttribute('data-ala', 'tip');
  tip.textContent = TIP;
  btn.setAttribute('aria-describedby', tip.id);
  const sync = (running: boolean) => {
    btn.disabled = running;
    btn.textContent = running ? 'Analyzing…' : 'Analyze';
  };
  sync(isRunning());
  onRunState(sync);
  btn.addEventListener('click', () => {
    if (!btn.disabled) runOnPage();
  });
  const header = readme.querySelector('.Box-header, [data-testid="readme-header"]');
  if (header) header.append(btn, tip);
  else readme.prepend(btn, tip);
  return btn;
}
