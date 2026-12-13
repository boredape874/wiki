import fs from 'node:fs';
import { root, dark, img, TL } from './lib/jui70.mjs';
const N = 'ne2def';
const ABS = decodeURI(new URL('./assets/rgb.gif', import.meta.url).pathname).replace(/^\//, '');
const asset = (f) => fs.readFileSync(new URL(`./assets/${f}`, import.meta.url));
const custom = (renderer, x, size, property_bag, extra = {}) => ({ type: 'custom', renderer, size, offset: [x, 1], layer: 3, ...TL, ...(property_bag ? { property_bag } : {}), ...extra });
const flip = (extra) => ({ anim_type: 'flip_book', frame_count: 8, fps: 0.1, ...extra });
const cell = (x, uv) => img('textures/ne2/flip2', [14, 14], { uv_size: [16, 16], uv, offset: [x, 0], layer: 1 });
const pano = (x, bag, extra) => custom('panorama_renderer', x, [50, 32], bag, extra);
const gif = (x, bag) => custom('animated_gif_renderer', x, [30, 30], bag);
const T = 'textures/ne2/pano';
export const extraFiles = {
  'textures/ne2/flip2.png': asset('flip2.png'), 'textures/ne2/rgb.gif': asset('rgb.gif'), 'textures/ne2/pano.png': asset('pano.png'),
  'ui/chest_screen.json': {
    namespace: 'chest',
    small_chest_screen: { absorbs_input: false },
    barrel_screen: { absorbs_input: false, is_modal: true },
    shulker_box_screen: { absorbs_input: false, is_modal: false },
    ender_chest_screen: { $close_on_player_hurt: false },
  },
  [`ui/${N}.json`]: { namespace: N, a: flip({ initial_uv: [48, 0] }), b: flip({ initial_uv: [0, 16] }), c: flip({ initial_uv: [48, 16], frame_step: 16 }), d: flip({ initial_uv: [48, 0], frame_count: 1 }), e: flip({ initial_uv: [0, 0], orientation: 'vertical', frame_count: 2 }) },
};
export const cases = [
  { id: 'n08-initial-uv', root: root(16, { a: cell(0, `@${N}.a`), b: cell(20, `@${N}.b`), c: cell(40, `@${N}.c`), d: cell(60, `@${N}.d`), e: cell(80, `@${N}.e`), r0: cell(120, [0, 0]), r3: cell(140, [48, 0]), r3b: cell(160, [48, 16]) }) },
  { id: 'n04-pano-a', root: root(34, { bg: dark(34), p0: pano(0, { '#texture': T }), p1: pano(55, { '#texture': T }, { rotation: 'gesture_x', bilinear: true }), p2: pano(110, { '#texture': `${T}.png` }), p3: pano(165, { '#texture': 'textures/ui/background_panorama' }) }) },
  { id: 'n04-pano-b', root: root(34, { bg: dark(34), p0: pano(0, { '#texture': T, '#texture_file_system': 'InAppPackage' }), p1: pano(55, { '#texture': T, '#texture_file_system': 'RawPath' }), p2: pano(110, { '#texture': T, '#texture_file_system': '' }, { rotation: 'auto' }), img: img(T, [50, 12], { offset: [165, 0], layer: 2 }) }) },
  { id: 'n04-gif-a', root: root(34, { bg: dark(34), g0: gif(0, { '#gif_path': 'textures/ne2/rgb' }), g1: gif(35, { '#gif_path': 'textures/ne2/rgb.gif' }), g2: gif(70, { '#gif_path': ABS }), g3: gif(105, { '#gif_path': ABS, '#pause_gif': true }), g4: gif(140, { '#gif_path': ABS.replace(/\//g, '\\') }) }) },
];
export const behavior = { script: `
import { world, system } from '@minecraft/server';
const log = (m) => { console.warn('NE ' + m); world.sendMessage('NE ' + m); };
const state = (p) => { const l = p.location; return 'slot=' + p.selectedSlotIndex + ' pos=' + l.x.toFixed(2) + ',' + l.z.toFixed(2) + ' hp=' + p.getComponent('health').currentValue; };
system.afterEvents.scriptEventReceive.subscribe((e) => {
  const p = e.sourceEntity; if (!p) return;
  if (e.id === 'ne:put') { const d = p.dimension; for (let y = 0; y < 3; y++) for (let x = -2; x < 3; x++) for (let z = -2; z < 5; z++) d.setBlockType({ x: 100 + x, y: 100 + y, z: 100 + z }, 'minecraft:air'); for (let x = -2; x < 3; x++) for (let z = -2; z < 5; z++) d.setBlockType({ x: 100 + x, y: 99, z: 100 + z }, 'minecraft:stone'); d.setBlockType({ x: 100, y: 101, z: 102 }, e.message); p.teleport({ x: 100.5, y: 100, z: 100.5 }, { rotation: { x: 8, y: 0 } }); p.selectedSlotIndex = 8; log('put ' + e.message); }
  if (e.id === 'ne:hurt') { const r = p.applyDamage(2); system.runTimeout(() => log('hurt applied=' + r + ' ' + state(p)), 4); }
  if (e.id === 'ne:state') log('state ' + e.message + ' ' + state(p));
});
` };
