import { make } from './lib/ne-world.mjs';
const base = make({ big: false, water: {} });
export const extraFiles = base.extraFiles;
export const cases = base.cases;
const tail = `
const P = [[302,100,306,'opq'],[303,100,306,'cut'],[304,100,306,'blend'],[302,100,338,'opq'],[303,100,338,'cut'],[304,100,338,'blend']];
system.afterEvents.scriptEventReceive.subscribe((e) => {
  const d = world.getDimension('overworld');
  if (e.id === 'ne:p19') for (const [x, y, z, t] of P) d.setBlockType({ x, y, z }, 'ne5:' + t);
  if (e.id === 'ne:p19' || e.id === 'ne:r19') for (const [x, y, z, t] of P) { try { log('r19 ' + e.message + ' ' + [x, y, z] + ' want=ne5:' + t + ' got=' + d.getBlock({ x, y, z })?.typeId); } catch (q) { log('r19 ' + q); } }
});
`;
export const behavior = { ...base.behavior, script: base.behavior.script + tail };
