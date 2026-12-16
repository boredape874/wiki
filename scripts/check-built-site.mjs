// Run on the complete Pages output. Both languages must work independently.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.BASE_URL ?? '/';
for (const [locale, docs, prefix] of [
  ['ko', 'docs', ''],
  ['en', 'i18n/en/docusaurus-plugin-content-docs/current', 'en/'],
]) {
  const dir = join('build', prefix);
  const expected = [];
  const actual = [];
  for (const name of readdirSync(docs, { recursive: true })) {
    if (!/\.mdx?$/.test(name)) continue;
    const source = readFileSync(join(docs, name), 'utf8');
    for (const [, file] of source.matchAll(/<video\b[^>]*\bsrc=\{require\(['"]@site\/static\/(video\/[^'"]+)['"]\)\.default\}/g)) {
      expected.push(base + prefix + file);
    }
  }
  const index = JSON.parse(readFileSync(join(dir, 'search-index.json'), 'utf8'));
  const pages = index[0].documents;
  assert(pages.some(page => page.u === base + prefix), locale + ' home missing from search');
  assert(pages.every(page => page.u.startsWith(base + prefix)), locale + ' search URL');
  const home = readFileSync(join(dir, 'index.html'), 'utf8');
  assert(home.includes('<html lang=' + locale) || home.includes('<html lang="' + locale + '"'), locale);
  for (const language of ['ko', 'en']) {
    assert(home.includes('hreflang=' + language) || home.includes('hreflang="' + language + '"'), language);
  }
  for (const name of readdirSync(dir, { recursive: true })) {
    if (!name.endsWith('.html') || (!prefix && /^en[\\/]/.test(name))) continue;
    const html = readFileSync(join(dir, name), 'utf8');
    for (const [tag] of html.matchAll(/<video\b[^>]*>/g)) {
      const src = tag.match(/\bsrc=["']?([^"'\s>]+)/)?.[1];
      if (!src?.startsWith(base + prefix + 'video/')) continue;
      assert.match(tag, /\bpreload=["']?none\b/);
      actual.push(src);
    }
  }
  assert.deepEqual(actual.sort(), expected.sort(), locale + ' video URLs');
  for (const url of new Set(actual)) {
    const path = url.slice((base + prefix).length);
    assert(readFileSync(join(dir, path)).equals(readFileSync(join('static', path))), url);
  }
  console.log(locale, actual.length, 'video references verified');
}
