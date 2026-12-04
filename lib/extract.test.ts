import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { extractLinks, parseRepoUrl, repoKey } from './extract';

const html = readFileSync(resolve(process.cwd(), 'tests/fixtures/readme.html'), 'utf8');
beforeEach(() => { document.documentElement.innerHTML = html; });

describe('parseRepoUrl', () => {
  it('lowercases and accepts repo and file links as repo', () => {
    expect(parseRepoUrl('https://github.com/Foo/Bar')).toEqual({ owner: 'foo', name: 'bar' });
    expect(parseRepoUrl('https://github.com/foo/bar/blob/main/x.md')).toEqual({ owner: 'foo', name: 'bar' });
  });
  it('rejects users, reserved, external', () => {
    expect(parseRepoUrl('https://github.com/someuser')).toBeNull();
    expect(parseRepoUrl('https://github.com/foo/bar/issues/3')).toBeNull();
    expect(parseRepoUrl('https://github.com/orgs/x/people')).toBeNull();
    expect(parseRepoUrl('https://example.com/a/b')).toBeNull();
  });
});

describe('extractLinks', () => {
  it('github: README scope, non-repo links are not analyzed', () => {
    const l = extractLinks(document, { hostname: 'github.com', href: 'https://github.com/x/y' });
    expect(l.length).toBe(7);
    expect(l.filter((x) => x.repo).map((x) => repoKey(x.repo!))).toEqual(['foo/bar', 'foo/bar', 'foo/bar']);
    expect(l.filter((x) => !x.repo).length).toBe(4);
  });
  it('off-github: only repo links, whole page', () => {
    const l = extractLinks(document, { hostname: 'example.org', href: 'https://example.org/' });
    expect(l.every((x) => x.repo)).toBe(true);
    expect(l.length).toBe(3);
  });
});
