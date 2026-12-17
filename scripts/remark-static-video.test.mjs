import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { compileSync } from '@mdx-js/mdx';
import remarkStaticVideo from '../src/plugins/remark-static-video.mjs';

const staticRoot = fileURLToPath(new URL('../static/', import.meta.url));
const compile = md => String(compileSync(md, { remarkPlugins: [[remarkStaticVideo, { staticRoot }]] }));

test('a static video is served directly, preserving the poster and controls', () => {
  const out = compile('<video controls poster={require("@site/static/img/cover.jpg").default} src={require("@site/static/video/hud-expression-cost.mp4").default} />');
  assert.match(out, /WikiVideo/);
  assert.match(out, /src: "video\/hud-expression-cost.mp4"/);
  assert.match(out, /controls: true/);
  assert.match(out, /poster: require\(/);
  assert.doesNotMatch(out, /require\("@site\/static\/video/);
});

test('missing static video fails compilation', () => {
  assert.throws(() => compile("<video src={require('@site/static/video/no-such-file.webm').default} />"), /Missing wiki video/);
});

test('code fences, remote URLs and dynamic sources stay untouched', () => {
  for (const input of ['~~~mdx\n<video src={require("@site/static/video/example.mp4").default} />\n~~~',
    '<video src="https://example.org/a.mp4" />', '<video src={props.src} />']) {
    assert.doesNotMatch(compile(input), /WikiVideo/);
  }
});
