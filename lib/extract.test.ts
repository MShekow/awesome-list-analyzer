import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { entryDescription, extractLinks, parseRepoUrl, repoKey } from './extract';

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

describe('entryDescription', () => {
  const first = (inner: string) => {
    document.body.innerHTML = inner;
    return document.querySelector('a')!;
  };
  it('returns the text after the link without its separator', () => {
    expect(entryDescription(first('<ul><li><a href="#">x</a> - A <em>fast</em> thing.</li></ul>'))).toBe('A fast thing.');
    expect(entryDescription(first('<ul><li><a href="#">x</a>: Thing</li></ul>'))).toBe('Thing');
  });
  it('stops at the next link or a nested list, and ignores extension markers', () => {
    expect(entryDescription(first('<ul><li><a href="#">x</a><span data-ala="ok">★</span> – One <a href="#">y</a> two</li></ul>'))).toBe('One');
    expect(entryDescription(first('<ul><li><a href="#">x</a><ul><li>child</li></ul></li></ul>'))).toBeNull();
  });
  it('reads past inline wrappers around the link, such as a bold name', () => {
    expect(entryDescription(first('<ol><li><strong><a href="#">x</a></strong> - A thing.</li></ol>'))).toBe('A thing.');
    expect(entryDescription(first('<ol><li><strong><a href="#">x</a><span data-ala="ok">★</span></strong> - A thing.</li></ol>'))).toBe('A thing.');
    expect(entryDescription(first('<ol><li><em><strong><a href="#">x</a></strong></em>: A thing.</li></ol>'))).toBe('A thing.');
  });
  it('does not read past a wrapper into a nested list or the next link', () => {
    expect(entryDescription(first('<ol><li><strong><a href="#">x</a></strong><ul><li>child</li></ul></li></ol>'))).toBeNull();
    expect(entryDescription(first('<ol><li><strong><a href="#">x</a></strong> - One <a href="#">y</a> two</li></ol>'))).toBe('One');
  });
  it('stops at a following link even when that link is wrapped', () => {
    expect(entryDescription(first('<ol><li><strong><a href="#">x</a></strong> - desc <strong><a href="#">y</a></strong></li></ol>'))).toBe('desc');
  });
  it('returns null outside a list item or with no text', () => {
    expect(entryDescription(first('<p><a href="#">x</a> - text</p>'))).toBeNull();
    expect(entryDescription(first('<ul><li><a href="#">x</a></li></ul>'))).toBeNull();
  });
});
