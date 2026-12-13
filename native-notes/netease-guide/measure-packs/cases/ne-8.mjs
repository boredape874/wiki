import fs from 'node:fs';
import { root, dark, img, TL } from './lib/jui70.mjs';
const N = 'ne2def';
const asset = (f) => fs.readFileSync(new URL(`./assets/${f}`, import.meta.url));
const custom = (renderer, x, size, property_bag, extra = {}) => ({ type: 'custom', renderer, size, offset: [x, 1], layer: 3, ...TL, ...(property_bag ? { property_bag } : {}), ...extra });
const flip = (extra) => ({ anim_type: 'flip_book', frame_count: 8, fps: 0.1, ...extra });
const cell = (x, uv) => img('textures/ne2/flip2', [14, 14], { uv_size: [16, 16], uv, offset: [x, 0], layer: 1 });
const pano = (x, bag, extra) => custom('panorama_renderer', x, [50, 32], bag, extra);
const gif = (x, bag) => custom('animated_gif_renderer', x, [30, 30], bag);
const T = 'textures/ne2/pano';
const ABS = decodeURI(new URL('./assets/pano', import.meta.url).pathname).replace(/^\//, '');
export const extraFiles = {
  'textures/ne2/pano.png': asset('pano.png'),
  'ui/server_form.json': { namespace: 'server_form', third_party_server_screen: { close_on_player_hurt: true } },
};
const bind = (tex, fsys) => ({ property_bag: { '#t': tex, '#f': fsys }, bindings: [{ binding_type: 'view', source_property_name: '#t', target_property_name: '#texture' }, { binding_type: 'view', source_property_name: '#f', target_property_name: '#texture_file_system' }], rotation: 'gesture_x', bilinear: true });
export const cases = [
  { id: 'n04-pano-d', root: root(34, { bg: dark(34), p0: pano(0, { '#texture': ABS, '#texture_file_system': 'RawPath' }, { rotation: 'gesture_x' }), p1: pano(55, { '#texture': ABS + '.png', '#texture_file_system': 'RawPath' }, { rotation: 'gesture_x' }), p2: pano(110, undefined, bind(T, 'InUserPackage')), p3: pano(165, undefined, bind(ABS + '.png', 'RawPath')) }) },
  { id: 'n04-pano-e', root: root(34, { bg: dark(34), p0: pano(0, { '#texture': ABS + '.png' }), p1: pano(55, { '#texture': ABS }), p2: pano(110, { '#texture': ABS + '.png', '#texture_file_system': 'InUserPackage' }), p3: pano(165, { '#texture': T, '#texture_file_system': 'InUserPackage' }, { rotation: 'none', bilinear: false }) }) },
];
export const behavior = { script: `
import { world, system } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
const log = (m) => { console.warn('NE ' + m); world.sendMessage('NE ' + m); };
const state = (p) => { const l = p.location; return 'slot=' + p.selectedSlotIndex + ' pos=' + l.x.toFixed(2) + ',' + l.z.toFixed(2) + ' hp=' + p.getComponent('health').currentValue; };
system.afterEvents.scriptEventReceive.subscribe((e) => {
  const p = e.sourceEntity; if (!p) return;
  if (e.id === 'ne:put') { const d = p.dimension; for (let y = 0; y < 3; y++) for (let x = -2; x < 3; x++) for (let z = -2; z < 5; z++) d.setBlockType({ x: 100 + x, y: 100 + y, z: 100 + z }, 'minecraft:air'); for (let x = -2; x < 3; x++) for (let z = -2; z < 5; z++) d.setBlockType({ x: 100 + x, y: 99, z: 100 + z }, 'minecraft:stone'); d.setBlockType({ x: 100, y: 101, z: 102 }, e.message); p.teleport({ x: 100.5, y: 100, z: 100.5 }, { rotation: { x: 8, y: 0 } }); p.selectedSlotIndex = 8; log('put ' + e.message); }
  if (e.id === 'ne:hurt') { const r = p.applyDamage(2); system.runTimeout(() => log('hurt applied=' + r + ' ' + state(p)), 4); }
  if (e.id === 'ne:hit') { const d = p.dimension; const c = d.spawnEntity('minecraft:cow', { x: 101.5, y: 100, z: 99.5 }); const r = p.applyDamage(2, { cause: 'entityAttack', damagingEntity: c }); system.runTimeout(() => { c.remove(); log('hit applied=' + r + ' ' + state(p)); }, 4); }
  if (e.id === 'ne:husk') { p.dimension.spawnEntity('minecraft:husk', { x: 100.5, y: 100, z: 99.2 }); }
  if (e.id === 'ne:clean') { for (const m of p.dimension.getEntities({ type: 'minecraft:husk' })) m.remove(); p.getComponent('health').resetToMaxValue(); }
  if (e.id === 'ne:form') new ActionFormData().title('t').body('b').button('x').show(p);
  if (e.id === 'ne:state') log('state ' + e.message + ' ' + state(p));
});
` };
