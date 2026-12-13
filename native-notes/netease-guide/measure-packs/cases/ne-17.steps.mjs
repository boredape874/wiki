import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  const shot = (name) => call('screenshot', { width: 1920, height: 1009 }, path.join(outDir, `${name}.png`));
  const cmd = (text) => call('send_chat', { text });
  const look = async (x, y, z, pitch, yaw = 0) => { cmd(`/tp @s ${x} ${y} ${z} ${yaw} ${pitch}`); await sleep(1500); };
  for (const c of ['/time set noon', '/weather clear', '/gamemode creative @s', '/gamerule sendcommandfeedback false', '/clear @s']) cmd(c);
  await look(302.5, 100, 301.5, 14); await sleep(6000);
  cmd('/scriptevent ne:tex l0 l1 l2 l5' + (outDir.includes('ne-14') ? '' : ' lb')); await sleep(3000); await look(302.5, 100, 301.5, 14); shot('legacy');
  console.log('[alive]', String(call('ui_screen')).trim().slice(0, 60));
  if (!outDir.includes('ne-16')) { await look(401.5, 104, 392.5, 35); await sleep(5000); await look(401.5, 104, 392.5, 35); shot('water-above'); await look(401.5, 93, 397.5, 0); await sleep(1500); shot('water-under'); }
  if (outDir.includes('ne-14')) {
    for (const v of [80, 12, 32, 48]) {
      call('options_set', { key: 'gfx_viewdistance', value: String(v) }); await sleep(9000);
      for (const z of [200.5, 170.5]) { await look(201.5, 140, z, -10); await sleep(3500); await look(201.5, 140, z, -10); shot(`blocks-vd${v}-${Math.floor(z)}`); }
    }
    console.log('[vd]', String(call('options_set', { key: 'gfx_viewdistance', value: '80' })).trim().slice(0, 120));
  }
  cmd('/gamerule sendcommandfeedback true');
}
