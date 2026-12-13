import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  const shot = (name) => call('screenshot', { width: 1920, height: 1009 }, path.join(outDir, `${name}.png`));
  const cmd = (text) => { const r = String(call('send_chat', { text })).trim().slice(0, 100); if (!r.startsWith('command submitted')) console.log(text, r); };
  const look = async (x, y, z, pitch, yaw = 0) => { cmd(`/tp @s ${x} ${y} ${z} ${yaw} ${pitch}`); await sleep(1500); };
  for (const c of ['/time set noon', '/weather clear', '/difficulty peaceful', '/gamemode creative @s', '/gamerule sendcommandfeedback false', '/clear @s', '/scriptevent ne:clean']) cmd(c);
  shot('labels');
  if (!outDir.includes('ne-11')) {
    await look(302.5, 100, 301.5, 14); await sleep(5000); cmd('/scriptevent ne:tex t0 t1 t2 t5'); await sleep(2500); shot('tex'); await sleep(500);
    cmd('/fill 298 100 306 308 100 306 air');
    await look(302.5, 100, 302.5, 14); await sleep(6000);
    for (const yaw of [0, 1]) for (const z of ['z_plain', 'z_le', 'z_slope', 'z_slope_gl', 'z_slope10', 'z_slopeneg', 'z_always']) { if (yaw) cmd('/tp @s 301.0 100 303.5 -25 20'); cmd(`/scriptevent ne:one ${z}`); await sleep(1600); shot(`one${yaw}-${z}`); }
    cmd('/scriptevent ne:clean');
    await look(302.5, 100, 300.5, 8);
    cmd('/scriptevent ne:give one two'); await sleep(1500); call('key', { key: '1' }); await sleep(2500); shot('held-one'); call('key', { key: '2' }); await sleep(2500); shot('held-two');
    call('key', { key: 'f5' }); await sleep(1500); shot('held-two-third'); call('key', { key: 'f5' }); await sleep(300); call('key', { key: 'f5' }); await sleep(800);
    cmd('/clear @s');
  }
  await look(401.5, 104, 392, 35); await sleep(3000);
  cmd('/scriptevent ne:water'); await sleep(2000); await look(401.5, 104, 392.5, 35); await sleep(5000); shot('water-above');
  await look(401.5, 93, 397.5, 0); await sleep(2500); shot('water-under');
  if (!outDir.includes('ne-11')) {
    cmd('/tickingarea add 192 100 208 223 100 399 ne5 true'); await look(201.5, 140, 200.5, 0); await sleep(12000);
    cmd('/scriptevent ne:blocks'); await sleep(2000);
    for (const z of [200.5, 170.5]) { await look(201.5, 140, z, 0); await sleep(6000); shot(`blocks-${z}`); }
    for (const v of [12, 32, 48]) { console.log('[vd]', String(call('options_set', { key: 'gfx_viewdistance', value: String(v) })).trim().slice(0, 160)); await sleep(8000); cmd('/tp @s 201.5 140 200.5 0 0'); await sleep(2000); shot(`blocks-vd${v}`); }
    console.log('[vd]', String(call('options_set', { key: 'gfx_viewdistance', value: '80' })).trim().slice(0, 160));
    cmd('/tickingarea remove ne5');
  }
  cmd('/gamerule sendcommandfeedback true');
}
