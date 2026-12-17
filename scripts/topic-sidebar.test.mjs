import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import test from 'node:test';
import topicSidebar from '../src/plugins/topic-sidebar.mjs';

test('topic navigation keeps IDs, localizes groups and leaves new pages discoverable', async () => {
  const docs = readdirSync('docs', {recursive: true})
    .filter(path => /\.mdx?$/.test(path))
    .map(path => {
      const id = path.replaceAll('\\', '/').replace(/\.mdx?$/, '');
      return {id, sourceDirName: id.includes('/') ? id.split('/').slice(0, -1).join('/') : '.'};
    });
  docs.push({id: 'design/future-example', sourceDirName: 'design'});
  const translations = JSON.parse(readFileSync('i18n/en/docusaurus-plugin-content-docs/current.json'));
  await topicSidebar({
    docs, categoriesMetadata: {}, item: {dirName: '.'},
    defaultSidebarItemsGenerator({docs: sorted, categoriesMetadata}) {
      assert.deepEqual(sorted.map(d => d.id), docs.map(d => d.id));
      const folder = id => sorted.find(d => d.id === id).sourceDirName;
      assert.equal(folder('design/future-example'), 'design');
      assert.equal(folder('guides/hud-server-data'), folder('design/json-ui-performance/radar-lab'));
      assert.equal(folder('server-ui/inventory-menus'), folder('design/invui/slot-dock'));
      for (const {label} of Object.values(categoriesMetadata)) {
        if (label) assert.ok(translations['sidebar.wiki.category.' + label]?.message, label);
      }
      return [];
    },
  });
});

test('Korean and English task indexes link to every guide and study', () => {
  for (const root of ['docs', 'i18n/en/docusaurus-plugin-content-docs/current']) {
    for (const section of ['guides', 'design']) {
      const dir = root + '/' + section;
      const index = readFileSync(dir + '/index.mdx', 'utf8');
      for (const file of readdirSync(dir, {recursive: true})) {
        if (file === 'index.mdx' || !file.endsWith('.mdx')) continue;
        const target = file.replaceAll('\\', '/');
        assert.ok(index.includes('(./' + target + ')') ||
          index.includes('(../' + section + '/' + target + ')'), dir + '/' + target);
      }
    }
  }
});
