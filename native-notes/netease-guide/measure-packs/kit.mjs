import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

const [, , casesFile, out, name] = process.argv;
if (!casesFile || !out || !name) { console.error('usage: node kit.mjs <cases.mjs> <out pack dir> <pack name>'); process.exit(2); }
const { cases, extraFiles = {}, behavior, lowerPack } =await import(pathToFileURL(path.resolve(casesFile)).href);
const ns = name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'ui'), { recursive: true });
const rows = cases.flatMap((c, i) => [
  { [`t_${i}`]: { type: 'label', text: `§e${c.id}`, size: ['100%', 10], font_scale_factor: 0.8 } },
  { [`${c.id.replace(/-/g, '_')}@${ns}.${c.id.replace(/-/g, '_')}_root`]: {} },
]);
const defs = { namespace: ns };
for (const c of cases) defs[`${c.id.replace(/-/g, '_')}_root`] = c.root;
const half = Math.ceil(rows.length / 4) * 2;
const column = (list) => ({ type: 'stack_panel', size: [230, '100%c'], controls: list });
defs.kit = { type: 'stack_panel', orientation: 'horizontal', anchor_from: 'top_left', anchor_to: 'top_left', offset: [2, 2], size: ['100%c', '100%cm'], layer: 200, controls: [{ left: column(rows.slice(0, half)) }, { right: column(rows.slice(half)) }] };
fs.writeFileSync(path.join(out, 'ui', `${ns}.json`), JSON.stringify(defs, null, 1));
const uiDefs = [`ui/${ns}.json`];
const hud = { namespace: 'hud', root_panel: { modifications: [{ array_name: 'controls', operation: 'insert_back', value: [{ [`${ns}_kit@${ns}.kit`]: {} }] }] } };
for (const [file, body] of Object.entries(extraFiles)) {
  if (file === 'ui/hud_screen.json') { Object.assign(hud, body, { root_panel: hud.root_panel }); continue; }
  fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
  fs.writeFileSync(path.join(out, file), typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body, null, 1));
  if (file.startsWith('ui/')) uiDefs.push(file);
}
fs.writeFileSync(path.join(out, 'ui', '_ui_defs.json'), JSON.stringify({ ui_defs: uiDefs }, null, 1));
fs.writeFileSync(path.join(out, 'ui', 'hud_screen.json'), JSON.stringify(hud, null, 1));
const uuid = (seed) => { const h = crypto.createHash('sha1').update(`${name}:${seed}`).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };
const header = uuid('header');
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({ format_version: 2, header: { name, description: cases.map((c) => c.id).join(', '), uuid: header, version: [1, 0, 0], min_engine_version: [1, 21, 0] }, modules: [{ type: 'resources', uuid: uuid('module'), version: [1, 0, 0] }] }, null, 1));
const lowerOut = `${out}-lower`;
fs.rmSync(lowerOut, { recursive: true, force: true });
if (lowerPack) {
  for (const [file, body] of Object.entries(lowerPack)) {
    fs.mkdirSync(path.dirname(path.join(lowerOut, file)), { recursive: true });
    fs.writeFileSync(path.join(lowerOut, file), typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body, null, 1));
  }
  const lowerHeader = uuid('lower-header');
  fs.writeFileSync(path.join(lowerOut, 'manifest.json'), JSON.stringify({ format_version: 2, header: { name: `${name}-lower`, description: 'measurement lower pack', uuid: lowerHeader, version: [1, 0, 0], min_engine_version: [1, 21, 0] }, modules: [{ type: 'resources', uuid: uuid('lower-module'), version: [1, 0, 0] }] }, null, 1));
  fs.writeFileSync(path.join(out, 'lower_uuid.txt'), lowerHeader);
}
const bpOut = path.join(path.dirname(path.dirname(out)), 'development_behavior_packs', path.basename(out));
fs.rmSync(bpOut, { recursive: true, force: true });
if (behavior) {
  fs.mkdirSync(path.join(bpOut, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(bpOut, 'scripts', 'main.js'), behavior.script);
  for (const [file, body] of Object.entries(behavior.files ?? {})) {
    fs.mkdirSync(path.dirname(path.join(bpOut, file)), { recursive: true });
    fs.writeFileSync(path.join(bpOut, file), typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body, null, 1));
  }
  const bpHeader = uuid('bp-header');
  fs.writeFileSync(path.join(bpOut, 'manifest.json'), JSON.stringify({
    format_version: 2,
    header: { name: `${name}-bp`, description: 'measurement behavior pack', uuid: bpHeader, version: [1, 0, 0], min_engine_version: [1, 21, 0] },
    modules: [{ type: 'script', language: 'javascript', uuid: uuid('bp-module'), version: [1, 0, 0], entry: 'scripts/main.js' }, ...(behavior.files ? [{ type: 'data', uuid: uuid('bp-data'), version: [1, 0, 0] }] : [])],
    dependencies: Object.entries(behavior.modules ?? { '@minecraft/server': '2.0.0', '@minecraft/server-ui': '2.0.0' }).map(([module_name, version]) => ({ module_name, version })),
  }, null, 1));
  fs.writeFileSync(path.join(out, 'bp_uuid.txt'), bpHeader);
}
console.log(header);
