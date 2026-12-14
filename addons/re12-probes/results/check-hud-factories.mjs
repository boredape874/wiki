import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [vanilla, tester] = process.argv.slice(2);
const { parseJsonc } = await import(pathToFileURL(path.resolve(tester, 'src/engine/jsonc.js')));
const { value: hud, error } = parseJsonc(readFileSync(path.join(vanilla, 'ui/hud_screen.json'), 'utf8'));
assert.equal(error, null);
const chain = ['in', 'stay', 'out'].map(stage => hud['anim_title_text_alpha_' + stage]);
assert.deepEqual(chain.map(a => a.duration), ['$title_fade_in_time', '$title_stay_time', '$title_fade_out_time']);
assert.deepEqual(chain.slice(0, 2).map(a => a.next), ['@hud.anim_title_text_alpha_stay', '@hud.anim_title_text_alpha_out']);
assert.equal(hud.hud_title_text.alpha, '@hud.anim_title_text_alpha_in');
assert.equal(hud.hud_actionbar_text.controls[0].actionbar_message.text, '$actionbar_text');

const runs = [];
for (const title of ['', 'RE12_TITLE']) {
  for (const actionbar of ['', 'RE12_BAR']) {
    const args = [path.join(tester, 'cli.mjs'), '--vanilla', vanilla, '--root', 'hud.hud_screen',
      '--host', 'hud', '--hud-title', title, '--actionbar', actionbar, '--w', '480', '--h', '270', '--json'];
    const result = JSON.parse(execFileSync(process.execPath, args, { encoding: 'utf8' }));
    const labels = result.labels.filter(row => /\/(hud_title_text_area\/hud_title_text\/title_frame\/title|hud_actionbar_text_area\/hud_actionbar_text\/actionbar_message)$/.test(row.where));
    assert.deepEqual(labels.map(row => row.text).sort(), [title, actionbar].filter(Boolean).sort());
    runs.push({ title, actionbar, controls: result.controls, labels });
  }
}
console.log(JSON.stringify({ durationVariables: chain.map(a => a.duration), runs }, null, 2));
