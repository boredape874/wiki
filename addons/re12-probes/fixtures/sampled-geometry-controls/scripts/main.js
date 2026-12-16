import { ScriptEventSource, system, world } from '@minecraft/server';

console.warn('SGC_BOOT Sampled Geometry Controls 1.0.1');
let started = false;
const wait = () => new Promise(resolve => system.runTimeout(resolve, 1));

async function clamp(dimension, rows) {
  for (const [fps, goal] of [[20,1],[24,1],[30,1],[60,1],[20,0]]) {
    const entity = dimension.spawnEntity('sgc:clamp',{x:8.5,y:205,z:8.5});
    const row = {fps,goal,samples:[]};
    rows.push(row);
    try {
      const step = 1/fps;
      entity.setProperty('sgc:dt', step);
      entity.setProperty('sgc:goal', goal);
      await wait();
      row.actualStep = entity.getProperty('sgc:dt');
      row.initial = entity.getProperty('sgc:value');
      if (!(row.actualStep > 0) || row.initial !== 0) throw Error('Input property control failed');
      for (let frame=1;frame<=Math.ceil(fps*0.4)+2;frame++) {
        entity.triggerEvent('sgc:step');
        await wait();
        const value = entity.getProperty('sgc:value');
        row.samples.push({frame,time:frame/fps,value:value ?? null});
      }
    } catch (error) { row.error = String(error); }
    finally { if (entity.isValid) entity.remove(); }
  }
}

function triangle(dimension, rows) {
  const projectedVertices = [[4,4],[12,4],[4,12]];
  for (const [originY, slope] of [[200.5,0],[201,0],[201,0.2]]) {
    const plane = x => originY + slope * (x-6.5);
    for (const [label, padding] of [['total_0.5',0.25],['total_0.75',0.375],['total_1',0.5],['distance_0.75',0.75]]) {
      const cells = [];
      const row = {originY,slope,label,padding,projectedVertices,cells};
      rows.push(row);
      const touched = [];
      try {
        for (let x=5;x<=8;x++) for (let z=5;z<=8;z++) {
          const u = (x+0.5-4)/8;
          const v = (z+0.5-4)/8;
          if (u<0 || v<0 || u+v>=1) continue;
          const column = {x,z,u,v,selected:[],actual:[]};
          cells.push(column);
          for (let y=199;y<=203;y++) {
            const block = dimension.getBlock({x,y,z});
            if (!block?.isAir) throw Error('Expected loaded air before placing a test cell');
            const distance = Math.abs(y+0.5-plane(x+0.5))/Math.hypot(1,slope);
            if (distance>padding) continue;
            column.selected.push(y);
            block.setType('minecraft:stone');
            touched.push(block);
          }
          for (let y=199;y<=203;y++) if (dimension.getBlock({x,y,z})?.typeId==='minecraft:stone') column.actual.push(y);
        }
      } catch (error) { row.error = String(error); }
      finally { for (const block of touched) block.setType('minecraft:air'); }
    }
  }
}

system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id!=='re12:batch' || event.sourceType!==ScriptEventSource.Server || started) return;
  started = true;
  const dimension = world.getDimension('overworld');
  const result = {clamp:[],triangle:[]};
  try {
    dimension.runCommand('tickingarea add circle 8 200 8 1 sgc_test true');
    for (let i=0;i<60;i++) await wait();
    try { await clamp(dimension,result.clamp); }
    catch (error) { result.clampError=String(error); }
    try { triangle(dimension,result.triangle); }
    catch (error) { result.triangleError=String(error); }
  } catch (error) { result.setupError=String(error); }
  console.warn('RE12_CAPTURE '+JSON.stringify(result));
});
