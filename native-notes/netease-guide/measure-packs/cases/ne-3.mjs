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
  'textures/ne2/pano.png': asset('pano.png'),
  'ui/chest_screen.json': {
    namespace: 'chest',
    small_chest_screen: { absorbs_input: false, is_modal: true },
    barrel_screen: { absorbs_input: false },
    shulker_box_screen: { is_modal: true },
    ender_chest_screen: { absorbs_input: false, is_modal: true, $close_on_player_hurt: true },
    small_chest_panel: { modifications: [{ array_name: 'controls', operation: 'insert_back', value: [{ ne3_pc: pano(0, { '#texture': T, '#panorama_view': true }, { layer: 90, size: [100, 50] }) }, { ne3_pd: pano(0, { '#texture': T, '#texture_file_system': 'InUserPackage', '#panorama_view': true }, { layer: 90, size: [100, 50], offset: [0, 60], rotation: 'gesture_x', bilinear: true }) }] }] },
  },
};
export const cases = [
  { id: 'n04-pano-c', root: root(34, { bg: dark(34), p0: pano(0, { '#texture': T, '#panorama_view': true }, { rotation: 'gesture_x' }), p1: pano(55, { '#texture': T, '#texture_file_system': 'InUserPackage', '#panorama_view': true, '#visible': true }, { rotation: 'auto' }), p2: pano(110, { '#texture': T, '#texture_file_system': 'InUserPackage', '#uv_offset_x': 0.0, '#gesture_mouse_delta_x': 1.0, '#scroll_button_release': true }, { rotation: 'gesture_x' }), p3: pano(165, { '#texture': 'textures/ui/panorama_0', '#panorama_view': true }, { rotation: 'gesture_x' }) }) },
];
export const behavior = { script: `
import { world, system } from '@minecraft/server';
const log = (m) => { console.warn('NE ' + m); world.sendMessage('NE ' + m); };
const state = (p) => { const l = p.location; return 'slot=' + p.selectedSlotIndex + ' pos=' + l.x.toFixed(2) + ',' + l.z.toFixed(2) + ' hp=' + p.getComponent('health').currentValue; };
system.afterEvents.scriptEventReceive.subscribe((e) => {
  const p = e.sourceEntity; if (!p) return;
  if (e.id === 'ne:put') { const d = p.dimension; for (let y = 0; y < 3; y++) for (let x = -2; x < 3; x++) for (let z = -2; z < 5; z++) d.setBlockType({ x: 100 + x, y: 100 + y, z: 100 + z }, 'minecraft:air'); for (let x = -2; x < 3; x++) for (let z = -2; z < 5; z++) d.setBlockType({ x: 100 + x, y: 99, z: 100 + z }, 'minecraft:stone'); d.setBlockType({ x: 100, y: 101, z: 102 }, e.message); p.teleport({ x: 100.5, y: 100, z: 100.5 }, { rotation: { x: 8, y: 0 } }); p.selectedSlotIndex = 8; log('put ' + e.message); }
  if (e.id === 'ne:hurt') { const r = p.applyDamage(2); system.runTimeout(() => log('hurt applied=' + r + ' ' + state(p)), 4); }
  if (e.id === 'ne:hit') { const d = p.dimension; const c = d.spawnEntity('minecraft:cow', { x: 101.5, y: 100, z: 99.5 }); const r = p.applyDamage(2, { cause: 'entityAttack', damagingEntity: c }); system.runTimeout(() => { c.remove(); log('hit applied=' + r + ' ' + state(p)); }, 4); }
  if (e.id === 'ne:husk') { p.dimension.spawnEntity('minecraft:husk', { x: 100.5, y: 100, z: 99.2 }); }
  if (e.id === 'ne:clean') { for (const m of p.dimension.getEntities({ type: 'minecraft:husk' })) m.remove(); p.getComponent('health').resetToMaxValue(); }
  if (e.id === 'ne:state') log('state ' + e.message + ' ' + state(p));
});
` };
