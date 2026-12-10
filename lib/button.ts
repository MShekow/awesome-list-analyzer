import { ensureStyle, isRunning, onRunState, runOnPage } from './page';

const TITLE = 'Analyze repo health';
const MEAN = 'From the Awesome-List Analyzer extension.';
const BODY =
  'Click to check every GitHub repo linked in this README. The extension marks each one with its health and popularity. Your original links stay on the page.';

const RUNNING_LABEL = 'Analyzing (may take > 15 seconds)';

export function isAwesomeRepoPage(loc: Pick<Location, 'pathname'> = location): boolean {
  const [owner, repo] = loc.pathname.split('/').filter(Boolean);
  return !!owner && !!repo && /^awesome/i.test(repo);
}

export function injectButton(doc: Document = document, loc: Pick<Location, 'pathname'> = location): HTMLButtonElement | null {
  if (!isAwesomeRepoPage(loc)) {
    doc.querySelectorAll('.ala-tip[data-ala="tip"]').forEach((n) => n.remove());
    return null;
  }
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
  const spinner = doc.createElement('span');
  spinner.className = 'ala-spinner';
  spinner.setAttribute('aria-hidden', 'true');
  const label = doc.createElement('span');
  btn.append(spinner, label);
  const tip = doc.createElement('span');
  tip.id = 'ala-button-tip';
  tip.className = 'ala-card';
  tip.setAttribute('data-ala', 'tip');
  tip.setAttribute('role', 'tooltip');
  for (const [cls, text] of [['ala-card-title', TITLE], ['ala-card-meaning', MEAN]] as const) {
    const line = doc.createElement('span');
    line.className = cls;
    line.textContent = text;
    tip.append(line);
  }
  tip.append(BODY);
  btn.setAttribute('aria-describedby', tip.id);
  wrap.append(btn, tip);
  let attached = false;
  const sync = (running: boolean) => {
    if (attached && !btn.isConnected) {
      off();
      return;
    }
    btn.disabled = running;
    btn.classList.toggle('ala-running', running);
    label.textContent = running ? RUNNING_LABEL : 'Analyze';
  };
  sync(isRunning());
  const off = onRunState(sync);
  btn.addEventListener('click', () => {
    if (!btn.disabled) runOnPage();
  });
  const header = slot ?? readme!.querySelector('.Box-header, [data-testid="readme-header"]');
  if (header) header.append(wrap);
  else readme!.prepend(wrap);
  attached = true;
  return btn;
}
