import fs from 'node:fs';
import { root, dark, lbl } from './jui70.mjs';
const asset = (f) => fs.readFileSync(new URL(`../assets/${f}`, import.meta.url));
const COLORS = ['red', 'blue', 'green', 'yellow', 'white', 'magenta', 'cyan'];
const tex = (c) => `textures/ne5/${c}`;
const cube = (origin, size, inflate) => ({ origin, size, uv: [0, 0], ...(inflate ? { inflate } : {}) });
const geo = (id, bones) => ({ description: { identifier: `geometry.ne5.${id}`, texture_width: 64, texture_height: 64, visible_bounds_width: 6, visible_bounds_height: 6, visible_bounds_offset: [0, 1, 0] }, bones });
const twoPart = (inflate) => [{ name: 'body', pivot: [0, 0, 0], cubes: [cube([-6, 0, -6], [12, 12, 12], inflate)] }, { name: 'head', pivot: [0, 12, 0], cubes: [cube([-4, 12, -4], [8, 8, 8], inflate)] }];
const geometry = { format_version: '1.12.0', 'minecraft:geometry': [
  geo('box', twoPart(0)), geo('near', twoPart(0.3)), geo('big', twoPart(1.5)),
  geo('zf', [{ name: 'body', pivot: [0, 0, 0], cubes: [cube([-5, 1, -6], [10, 10, 12])] }]),
  geo('probe', [{ name: 'root', pivot: [0, 24, 0], cubes: [cube([-10, 34, -2], [4, 4, 4])] }, { name: 'helmet', pivot: [0, 24, 0], cubes: [cube([6, 34, -2], [4, 4, 4])] }]),
  geo('held', [{ name: 'heldbone', binding: 'q.item_slot_to_bone_name(c.item_slot)', pivot: [0, 24, 0], cubes: [cube([-3, 21, -3], [6, 6, 6])] }]),
  geo('arm', [{ name: 'armbone', binding: 'q.item_slot_to_bone_name(c.item_slot)', pivot: [0, 24, 0], cubes: [cube([-3, 29, -3], [6, 6, 6])] }]),
] };
const stencil = (func, ref, op) => ({ frontFace: { stencilFunc: func, stencilFailOp: 'Keep', stencilDepthFailOp: op, stencilPassOp: op }, backFace: { stencilFunc: func, stencilFailOp: 'Keep', stencilDepthFailOp: op, stencilPassOp: op }, ...(ref === undefined ? {} : { stencilRef: ref }), stencilReadMask: 255, stencilWriteMask: 255 });
const write = (ref, mask) => ({ '+states': ['StencilWrite', 'EnableStencilTest'], ...stencil('Always', ref, 'Replace'), ...(mask ? { stencilReadMask: mask, stencilWriteMask: mask } : {}) });
const test = (func, ref, extra) => ({ '+states': ['EnableStencilTest'], ...stencil(func, ref, 'Keep'), ...extra });
const outline = (ref) => ({ '+states': ['EnableStencilTest', 'InvertCulling'], ...stencil('NotEqual', ref, 'Keep'), stencilReadMask: ref, stencilWriteMask: ref, depthFunc: 'Always', depthBias: 0.0, slopeScaledDepthBias: 0.1 });
const E = 'entity_alphatest';
const material = { materials: { version: '1.0.0',
  [`ne5_w117:${E}`]: write(117, 117), [`ne5_o117:${E}`]: outline(117), [`ne5_w20:${E}`]: write(20, 20), [`ne5_o20:${E}`]: outline(20),
  [`ne5_w5:${E}`]: write(5),
  [`ne5_s_eq5:${E}`]: test('Equal', 5), [`ne5_s_eq7:${E}`]: test('Equal', 7), [`ne5_s_eq5_ov0:${E}`]: test('Equal', 5, { stencilRefOverride: 0 }), [`ne5_s_eq7_ov0:${E}`]: test('Equal', 7, { stencilRefOverride: 0 }), [`ne5_s_eq7_ov1:${E}`]: test('Equal', 7, { stencilRefOverride: 1 }),
  [`ne5_s_none_ov0:${E}`]: test('Equal', undefined, { stencilRefOverride: 0 }), [`ne5_s_none_ov1:${E}`]: test('Equal', undefined, { stencilRefOverride: 1 }), [`ne5_s_none:${E}`]: test('Equal', undefined),
  [`ne5_z_le:${E}`]: { depthFunc: 'LessEqual' }, [`ne5_z_slope:${E}`]: { depthFunc: 'LessEqual', depthBias: 0.0, slopeScaledDepthBias: 0.1 }, [`ne5_z_slope_gl:${E}`]: { depthFunc: 'LessEqual', depthBias: 0.0, slopeScaledDepthBias: 0.1, depthBiasOGL: 0.0, slopeScaledDepthBiasOGL: 0.5 }, [`ne5_z_slope10:${E}`]: { depthFunc: 'LessEqual', depthBias: 0.0, slopeScaledDepthBias: 10.0 }, [`ne5_z_slopeneg:${E}`]: { depthFunc: 'LessEqual', depthBias: 0.0, slopeScaledDepthBias: -10.0 }, [`ne5_z_always:${E}`]: { depthFunc: 'Always' },
  [`ne5_hidden:${E}`]: { depthFunc: 'Greater' },
} };
const R = (g, m, t) => ({ g, m, t });
const entities = {
  out117: [R('box', 'ne5_w117', 'red'), R('big', 'ne5_o117', 'white')], out20: [R('box', 'ne5_w20', 'red'), R('big', 'ne5_o20', 'white')],
  s_eq5: [R('box', 'ne5_w5', 'red'), R('near', 'ne5_s_eq5', 'blue')], s_eq7: [R('box', 'ne5_w5', 'red'), R('near', 'ne5_s_eq7', 'blue')],
  s_eq5_ov0: [R('box', 'ne5_w5', 'red'), R('near', 'ne5_s_eq5_ov0', 'blue')], s_eq7_ov0: [R('box', 'ne5_w5', 'red'), R('near', 'ne5_s_eq7_ov0', 'blue')], s_eq7_ov1: [R('box', 'ne5_w5', 'red'), R('near', 'ne5_s_eq7_ov1', 'blue')],
  s_none: [R('box', 'ne5_w5', 'red'), R('near', 'ne5_s_none', 'blue')], s_none_ov0: [R('box', 'ne5_w5', 'red'), R('near', 'ne5_s_none_ov0', 'blue')], s_none_ov1: [R('box', 'ne5_w5', 'red'), R('near', 'ne5_s_none_ov1', 'blue')],
  z_plain: [R('box', E, 'red'), R('zf', E, 'blue')], z_le: [R('box', E, 'red'), R('zf', 'ne5_z_le', 'blue')], z_slope: [R('box', E, 'red'), R('zf', 'ne5_z_slope', 'blue')], z_slope_gl: [R('box', E, 'red'), R('zf', 'ne5_z_slope_gl', 'blue')], z_slope10: [R('box', E, 'red'), R('zf', 'ne5_z_slope10', 'blue')], z_slopeneg: [R('box', E, 'red'), R('zf', 'ne5_z_slopeneg', 'blue')], z_always: [R('box', E, 'red'), R('zf', 'ne5_z_always', 'blue')],
  rc_red_blue: [R('box', E, 'red'), R('box', E, 'blue')], rc_blue_red: [R('box', E, 'blue'), R('box', E, 'red')], rc_rbg: [R('box', E, 'red'), R('box', E, 'blue'), R('box', E, 'green')],
};
const controllers = {};
const client = {}; const server = {};
const add = (id, rcs, parts) => {
  const d = { identifier: `ne5:${id}`, materials: {}, textures: {}, geometry: {}, render_controllers: [] };
  rcs.forEach((r, i) => {
    d.materials[`m${i}`] = r.m; d.textures[`t${i}`] = tex(r.t); d.geometry[`g${i}`] = `geometry.ne5.${r.g}`;
    const name = `controller.render.ne5_${id}_${'zyx'[i]}`;
    controllers[name] = { geometry: `Geometry.g${i}`, materials: parts ?? [{ '*': `Material.m${i}` }], textures: [`Texture.t${i}`] };
    d.render_controllers.push(name);
  });
  if (parts) d.materials.hid = 'ne5_hidden';
  client[`entity/ne5_${id}.entity.json`] = { format_version: '1.10.0', 'minecraft:client_entity': { description: d } };
  server[`entities/ne5_${id}.json`] = { format_version: '1.21.0', 'minecraft:entity': { description: { identifier: `ne5:${id}`, is_spawnable: false, is_summonable: true }, components: { 'minecraft:physics': { has_gravity: false, has_collision: false }, 'minecraft:collision_box': { width: 0.8, height: 1.3 }, 'minecraft:health': { value: 20, max: 20 }, 'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: 'no' } }, 'minecraft:nameable': { always_show: true, allow_name_tag_renaming: true }, 'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false } } } };
};
for (const [id, rcs] of Object.entries(entities)) add(id, rcs);
add('m_star_head', [R('box', E, 'green')], [{ '*': 'Material.m0' }, { head: 'Material.hid' }]);
add('m_head_star', [R('box', E, 'green')], [{ head: 'Material.hid' }, { '*': 'Material.m0' }]);
add('m_star_only', [R('box', E, 'green')], [{ '*': 'Material.m0' }]);
controllers['controller.render.ne5_probe'] = { geometry: 'Geometry.ne5probe', materials: [{ '*': 'Material.default' }], textures: ['Texture.ne5probe'], part_visibility: [{ '*': true }, { helmet: 'variable.helmet_layer_visible' }] };
controllers['controller.render.ne5_item_z'] = { geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }], textures: ['Texture.default'] };
controllers['controller.render.ne5_item_y'] = { geometry: 'Geometry.arm', materials: [{ '*': 'Material.default' }], textures: ['Texture.arm'] };
const item = (id, icon, extra = {}) => ({ format_version: '1.21.0', 'minecraft:item': { description: { identifier: `ne5:${id}`, menu_category: { category: 'items' } }, components: { 'minecraft:icon': icon, 'minecraft:display_name': { value: id }, ...extra } } });
const helm = { 'minecraft:max_stack_size': 1, 'minecraft:wearable': { slot: 'slot.armor.head', protection: 1 } };
const items = {
  'items/ne5_two.json': item('two', 'ne5_green'), 'items/ne5_one.json': item('one', 'ne5_green'),
  'items/ne5_helm0.json': item('helm0', 'ne5_red', helm), 'items/ne5_helm1.json': item('helm1', 'ne5_blue', helm), 'items/ne5_helmx.json': item('helmx', 'ne5_yellow', helm),
  'items/ne5_k_arr.json': item('k_arr', 'ne5_arr'), 'items/ne5_k_arr1.json': item('k_arr1', 'ne5_arr:1'), 'items/ne5_k_y.json': item('k_y', 'ne5_y'), 'items/ne5_k_y1.json': item('k_y1', 'ne5_y:1'), 'items/ne5_k_big.json': item('k_big', 'ne5_big:2147483648'), 'items/ne5_k_bigbase.json': item('k_bigbase', 'ne5_big'),
};
const attach = (id, d) => ({ format_version: '1.10.0', 'minecraft:attachable': { description: { identifier: `ne5:${id}`, materials: { default: E, enchanted: 'entity_alphatest_glint' }, ...d } } });
const held = (two) => ({ textures: { default: tex('green'), arm: tex('magenta'), enchanted: 'textures/misc/enchanted_item_glint' }, geometry: { default: 'geometry.ne5.held', arm: 'geometry.ne5.arm' }, render_controllers: ['controller.render.ne5_item_z', ...(two ? ['controller.render.ne5_item_y'] : [])] });
const armor = (v) => ({ materials: { default: 'armor', enchanted: 'armor_enchanted' }, textures: { default: 'textures/models/armor/iron_1', enchanted: 'textures/misc/enchanted_item_glint' }, geometry: { default: 'geometry.humanoid.armor.helmet' }, ...(v === undefined ? {} : { scripts: { parent_setup: `variable.helmet_layer_visible = ${v};` } }), render_controllers: ['controller.render.armor'] });
const player = JSON.parse(fs.readFileSync(process.env.VANILLA_PLAYER_ENTITY, 'utf8'));
const pd = player['minecraft:client_entity'].description;
pd.geometry.ne5probe = 'geometry.ne5.probe'; pd.textures.ne5probe = tex('magenta');
pd.render_controllers.push({ 'controller.render.ne5_probe': '!variable.is_first_person' });
const block = (id, method) => ({ format_version: '1.21.40', 'minecraft:block': { description: { identifier: `ne5:${id}` }, components: { 'minecraft:geometry': 'minecraft:geometry.full_block', 'minecraft:material_instances': { '*': { texture: `ne5_${id}`, render_method: method } }, 'minecraft:light_dampening': 0 } } });
const script = `
import { world, system, ItemStack } from '@minecraft/server';
const log = (m) => console.warn('NE ' + m);
const G = {
  outline: ['out117', 'out20'],
  stencil: ['s_eq5', 's_eq7', 's_eq5_ov0', 's_eq7_ov0', 's_eq7_ov1', 's_none', 's_none_ov0', 's_none_ov1'],
  zfight: ['z_plain', 'z_le', 'z_slope', 'z_slope_gl', 'z_slope10', 'z_slopeneg', 'z_always'],
  order: ['rc_red_blue', 'rc_blue_red', 'rc_rbg', 'm_star_only', 'm_star_head', 'm_head_star'],
};
const clear = (d) => { for (const e of d.getEntities()) if (e.typeId.startsWith('ne5:')) e.remove(); };
const air = (d, x0, y0, z0, x1, y1, z1, t) => d.runCommand('fill ' + [x0, y0, z0, x1, y1, z1].join(' ') + ' ' + (t || 'air'));
system.afterEvents.scriptEventReceive.subscribe((e) => {
  const p = e.sourceEntity; if (!p) return; const d = p.dimension; const m = e.message;
  try {
    if (e.id === 'ne:group') {
      clear(d); air(d, 292, 100, 298, 312, 108, 316); air(d, 292, 99, 298, 312, 99, 316, 'smooth_stone');
      const ids = G[m]; const w = ids.length > 4 ? 1.5 : 2.5;
      ids.forEach((id, i) => { const x = 302.5 - (i - (ids.length - 1) / 2) * w; const n = d.spawnEntity('ne5:' + id, { x, y: 100, z: 306.5 }, { initialRotation: 205 }); n.nameTag = id; });
      p.teleport({ x: 302.5, y: 100, z: 300.5 }, { rotation: { x: 8, y: 0 } });
      if (m === 'outline') { d.setBlockType({ x: 303, y: 100, z: 304 }, 'minecraft:dirt'); const c = d.spawnEntity('minecraft:armor_stand', { x: 302.5, y: 100, z: 305.2 }); c.nameTag = 'stand'; }
      log('group ' + m + ' ' + d.getEntities().filter((x) => x.typeId.startsWith('ne5:')).length);
    }
    if (e.id === 'ne:tex') {
      clear(d); air(d, 292, 100, 298, 312, 108, 316); air(d, 292, 99, 298, 312, 99, 316, 'smooth_stone');
      m.split(' ').forEach((id, i) => { try { d.setBlockType({ x: 306 - i * 2, y: 100, z: 306 }, 'ne5:' + id); } catch (x) { log('tex ' + id + ' ' + x); } }); log('tex ' + m);
    }
    if (e.id === 'ne:one') {
      clear(d); const n = d.spawnEntity('ne5:' + m, { x: 302.5, y: 100, z: 306.5 }, { initialRotation: 205 }); n.nameTag = m; log('one ' + m);
    }
    if (e.id === 'ne:blocks') {
      const T = ['cut', 'cutop', 'blend', 'opq']; let n = 0;
      for (let i = 1; i <= 12; i++) { const z = 200 + i * 16; const y = 140 + Math.round((i - 4) * i * 16 * 0.05); T.forEach((t, k) => { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { try { const q = d.getBlock({ x: 208 - k * 5 - a, y: y + b, z }); if (q) { q.setType('ne5:' + t); n++; } } catch (x) {} } }); }
      air(d, 200, 138, 199, 203, 138, 201, 'barrier'); air(d, 200, 138, 169, 203, 138, 171, 'barrier');
      log('blocks placed ' + n);
    }
    if (e.id === 'ne:water') {
      air(d, 395, 88, 395, 407, 108, 426); air(d, 395, 88, 395, 407, 99, 426, 'stone'); air(d, 400, 103, 391, 403, 103, 393, 'barrier'); air(d, 396, 89, 396, 406, 99, 425, 'water');
      const W = ['white', 'red', 'yellow', 'lime', 'blue', 'magenta'];
      W.forEach((c, i) => air(d, 396 + i, 89, 400 + i * 5, 396 + i, 97, 400 + i * 5, c + '_wool'));
      air(d, 398, 88, 396, 404, 88, 425, 'white_wool');
      log('water biome=' + (d.getBiome ? d.getBiome({ x: 401, y: 95, z: 401 }).id : '?'));
    }
    if (e.id === 'ne:give') { const inv = p.getComponent('inventory').container; inv.clearAll(); m.split(' ').forEach((id, i) => { try { inv.setItem(i, new ItemStack('ne5:' + id, 1)); } catch (x) { log('give ' + id + ' ' + x); } }); p.selectedSlotIndex = 0; log('give ' + m); }
    if (e.id === 'ne:head') { p.getComponent('equippable').setEquipment('Head', m === 'none' ? undefined : new ItemStack('ne5:' + m, 1)); log('head ' + m); }
    if (e.id === 'ne:clean') { clear(d); for (const x of d.getEntities({ type: 'minecraft:armor_stand' })) x.remove(); }
  } catch (x) { log('error ' + e.id + ' ' + x); }
});
`;
export const make = ({ big, water, tex: tx = {}, legacy = {}, small = false }) => ({
  extraFiles: {
    ...Object.fromEntries(COLORS.map((c) => [`textures/ne5/${c}.png`, asset(`c_${c}.png`)])),
    ...Object.fromEntries(['cut', 'cutop', 'blend', 'opq'].map((c) => [`textures/ne5/b_${c}.png`, asset(`b_${c}.png`)])),
    'textures/terrain_texture.json': { resource_pack_name: 'ne5', texture_name: 'atlas.terrain', texture_data: Object.fromEntries(['cut', 'cutop', 'blend', 'opq'].map((c) => [`ne5_${c}`, { textures: `textures/ne5/b_${c}` }]).concat([['ne5_arr', { textures: [tex('red'), tex('blue'), tex('yellow')] }]])) },
    'textures/item_texture.json': { resource_pack_name: 'ne5', texture_name: 'atlas.items', texture_data: { ...Object.fromEntries(COLORS.map((c) => [`ne5_${c}`, { textures: tex(c) }])), ne5_arr: { textures: [tex('red'), tex('blue')] }, 'ne5_y:1': { textures: tex('yellow') }, ...(big ? { 'ne5_big:2147483648': { textures: tex('cyan') } } : {}) } },
    ...(Object.keys(legacy).length ? { 'blocks.json': { format_version: '1.21.40', ...Object.fromEntries(Object.entries(legacy).map(([id, t]) => [`ne5:${id}`, { textures: t, sound: 'stone' }])) } } : {}),
    'font/glyph_E1.png': asset('glyph_dirty.png'), 'font/glyph_E2.png': asset('glyph_clean.png'),
    'models/entity/ne5.geo.json': geometry, 'materials/entity.material': material,
    'render_controllers/ne5.render_controllers.json': { format_version: '1.10.0', render_controllers: controllers },
    'entity/player.entity.json': player, ...client,
    'attachables/ne5_two.json': attach('two', held(true)), 'attachables/ne5_one.json': attach('one', held(false)),
    'attachables/ne5_helm0.json': attach('helm0', armor('0.0')), 'attachables/ne5_helm1.json': attach('helm1', armor('1.0')), 'attachables/ne5_helmx.json': attach('helmx', armor()),
    'biomes_client.json': { biomes: { default: water, plains: water } },
  },
  behavior: { script, modules: { '@minecraft/server': '2.0.0' }, files: { ...server, ...items, ...Object.fromEntries([['cut', 'alpha_test'], ['cutop', 'alpha_test_to_opaque'], ['blend', 'blend'], ['opq', 'opaque']].map(([id, m]) => [`blocks/ne5_${id}.json`, block(id, m)])), ...Object.fromEntries(Object.entries(tx).map(([id, t]) => [`blocks/ne5_${id}.json`, { format_version: '1.21.40', 'minecraft:block': { description: { identifier: `ne5:${id}` }, components: { 'minecraft:geometry': 'minecraft:geometry.full_block', 'minecraft:material_instances': { '*': { texture: t, render_method: 'opaque' } } } } }])), ...Object.fromEntries(Object.keys(legacy).map((id) => [`blocks/ne5_${id}.json`, { format_version: '1.21.40', 'minecraft:block': { description: { identifier: `ne5:${id}` }, components: { 'minecraft:light_dampening': 15 } } }])) } },
  cases: small ? [{ id: 'mark', root: root(4, { a: lbl('', {}) }) }] : [
    { id: 'n21-cn', root: root(110, { bg: dark(110), ...Object.fromEntries([undefined, 'default', 'smooth', 'unicode', 'rune', 'MinecraftTen'].map((f, k) => [`f${k}`, lbl('Ag1 \u4e2d\u6587\u6d4b\u8bd5 \ud55c\uae00 ' + (f ?? 'none'), { offset: [2, 2 + k * 18], layer: 3, font_scale_factor: 1.3, ...(f ? { font_type: f } : {}) })])) }) },
    { id: 'n21-latin', root: root(110, { bg: dark(110), ...Object.fromEntries([undefined, 'default', 'smooth', 'unicode', 'rune', 'MinecraftTen'].map((f, k) => [`f${k}`, lbl('Ag1 testing ' + (f ?? 'none'), { offset: [2, 2 + k * 18], layer: 3, font_scale_factor: 1.3, ...(f ? { font_type: f } : {}) })])) }) },
  ],
});
