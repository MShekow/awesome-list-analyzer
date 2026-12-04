import type { RepoRef } from './messages';

const RESERVED = new Set([
  'about', 'account', 'apps', 'orgs', 'topics', 'sponsors', 'settings', 'marketplace', 'features',
  'collections', 'explore', 'notifications', 'pulls', 'issues', 'search', 'login', 'logout', 'join',
  'pricing', 'enterprise', 'security', 'customer-stories', 'readme', 'trending', 'new', 'organizations',
  'codespaces', 'contact', 'events', 'site', 'stars', 'watching', 'users', 'team', 'solutions',
  'resources', 'premium-support', 'github-copilot', 'copilot', 'git-guides', 'models', 'mcp',
]);

export function parseRepoUrl(href: string, base?: string): RepoRef | null {
  let u: URL;
  try {
    u = new URL(href, base);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.hostname !== 'github.com' && u.hostname !== 'www.github.com') return null;
  const [owner, rawName, kind] = u.pathname.split('/').filter(Boolean);
  if (kind && kind !== 'blob' && kind !== 'tree') return null;
  if (!owner || !rawName || RESERVED.has(owner.toLowerCase())) return null;
  const name = rawName.replace(/\.git$/i, '');
  if (!/^[A-Za-z0-9-]+$/.test(owner) || !/^[A-Za-z0-9._-]+$/.test(name)) return null;
  return { owner: owner.toLowerCase(), name: name.toLowerCase() };
}

export const repoKey = (r: RepoRef) => `${r.owner}/${r.name}`;

export type ExtractedLink = { el: HTMLAnchorElement; repo: RepoRef | null };

const README_SELECTORS = ['article.markdown-body', '#readme .markdown-body', '#readme'];

export function findScope(doc: Document, loc: { hostname: string }): ParentNode {
  if (loc.hostname === 'github.com') {
    for (const s of README_SELECTORS) {
      const el = doc.querySelector(s);
      if (el) return el;
    }
  }
  return doc;
}

export function extractLinks(doc: Document, loc: { hostname: string; href: string }): ExtractedLink[] {
  const onGithub = loc.hostname === 'github.com';
  const out: ExtractedLink[] = [];
  for (const el of Array.from(findScope(doc, loc).querySelectorAll<HTMLAnchorElement>('a[href]'))) {
    if (el.closest('[data-ala]')) continue;
    const href = el.getAttribute('href') ?? '';
    if (href.startsWith('#') || /^(javascript|mailto):/i.test(href)) continue;
    const repo = parseRepoUrl(href, loc.href);
    if (repo || onGithub) out.push({ el, repo });
  }
  return out;
}
