import { ensureStyle, isRunning, onRunState, runOnPage } from './page';

const TITLE = 'Analyze repo health';
const MEAN = 'From the Awesome-List Analyzer extension.';
const BODY =
  'Click to check every GitHub repo linked in this README. The extension marks each one with its health and popularity. Your original links stay on the page.';

export function injectButton(doc: Document = document): HTMLButtonElement | null {
  const slot = doc.querySelector('[class*="readmeHeaderSlot"]');
  const readme = doc.querySelector('#readme');
  if (!slot && !readme) return null;
  const existing = doc.querySelector<HTMLButtonElement>('button[data-ala="button"]');
  if (existing) return existing;
  ensureStyle(doc);
  const wrap = doc.createElement('span');
  wrap.className = 'ala-tip';
  wrap.setAttribute('data-ala', 'tip');
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.setAttribute('data-ala', 'button');
  btn.className = 'ala-button';
  const tip = doc.createElement('span');
  tip.id = 'ala-button-tip';
  tip.className = 'ala-card';
  tip.setAttribute('data-ala', 'tip');
  tip.setAttribute('role', 'tooltip');
  for (const [cls, text] of [['ala-card-title', TITLE], ['ala-card-meaning', MEAN], ['ala-card-body', BODY]] as const) {
    const line = doc.createElement('span');
    line.className = cls;
    line.textContent = text;
    tip.append(line);
  }
  btn.setAttribute('aria-describedby', tip.id);
  wrap.append(btn, tip);
  const sync = (running: boolean) => {
    btn.disabled = running;
    btn.textContent = running ? 'Analyzing…' : 'Analyze';
  };
  sync(isRunning());
  onRunState(sync);
  btn.addEventListener('click', () => {
    if (!btn.disabled) runOnPage();
  });
  const header = slot ?? readme!.querySelector('.Box-header, [data-testid="readme-header"]');
  if (header) header.append(wrap);
  else readme!.prepend(wrap);
  return btn;
}
