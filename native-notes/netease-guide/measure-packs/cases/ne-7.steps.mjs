import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  const shot = (name) => call('screenshot', { width: 1920, height: 1009 }, path.join(outDir, `${name}.png`));
  const cmd = (text) => { const r = String(call('send_chat', { text })).trim().slice(0, 100); if (!r.startsWith('/')) console.log(text, r); };
  const look = async (x, y, z, pitch, yaw = 0) => { cmd(`/tp @s ${x} ${y} ${z} ${yaw} ${pitch}`); await sleep(1500); };
  const hud = async () => { for (let i = 0; i < 5; i++) { if (String(call('ui_screen')).includes('hud_screen')) return; call('key', { key: 'escape' }); await sleep(1000); } console.log('STUCK', String(call('ui_screen')).slice(0, 80)); };
  console.log('[options]', String(call('options_get', { filter: 'gfx_viewdistance' })).trim().replace(/\s+/g, ' ').slice(0, 300));
  for (const c of ['/time set noon', '/weather clear', '/gamerule dodaylightcycle false', '/difficulty peaceful', '/gamemode creative @s', '/tp @s 302.5 112 300.5']) cmd(c);
  call('batch', { actions: [{ tool: 'key', key: 'jump', action: 'down' }, { tool: 'wait', ms: 40 }, { tool: 'key', key: 'jump', action: 'up' }, { tool: 'wait', ms: 120 }, { tool: 'key', key: 'jump', action: 'down' }, { tool: 'wait', ms: 40 }, { tool: 'key', key: 'jump', action: 'up' }] });
  await sleep(6000); shot('glyph');
  cmd('/clear @s');
  for (const g of ['outline', 'stencil', 'zfight', 'order']) {
    cmd(`/scriptevent ne:group ${g}`); await sleep(2500); shot(`g-${g}`);
    if (g !== 'outline') { await look(304.6, 100, 303.6, 22, -20); shot(`g-${g}-l`); await look(300.6, 100, 303.6, 22, 20); shot(`g-${g}-r`); continue; }
    cmd('/gamemode survival @s'); await sleep(500);
    call('key', { key: 'e' }); await sleep(1800); await look(302.5, 100, 300.5, 8); shot('g-outline-inv'); await hud();
    call('key', { key: 't' }); await sleep(1500); await look(302.5, 100, 300.5, 8); shot('g-outline-chat'); await hud();
    cmd('/gamemode creative @s'); await sleep(500); cmd('/scriptevent ne:clean'); await sleep(500);
  }
  cmd('/scriptevent ne:clean'); await sleep(500);
  await look(302.5, 100, 300.5, 8);
  cmd('/scriptevent ne:give one two'); await sleep(1500); call('key', { key: '1' }); await sleep(1500); shot('held-one'); call('key', { key: '2' }); await sleep(1500); shot('held-two');
  cmd('/scriptevent ne:give k_arr k_arr1 k_y k_y1 k_big k_bigbase'); await sleep(2000); shot('icons');
  for (const h of ['none', 'helmx', 'helm1', 'helm0']) { cmd(`/scriptevent ne:head ${h}`); await sleep(600); call('key', { key: 'f5' }); await sleep(300); call('key', { key: 'f5' }); await sleep(1500); shot(`head-${h}`); call('key', { key: 'f5' }); await sleep(700); }
  cmd('/clear @s');
  cmd('/scriptevent ne:head none');
  await look(401.5, 104, 392, 35); await sleep(3000);
  cmd('/scriptevent ne:water'); await sleep(5000); shot('water-above');
  await look(401.5, 93, 397.5, 0); await sleep(1500); shot('water-under');
  cmd('/tickingarea add 192 100 208 223 100 399 ne5 true'); await look(201.5, 140, 200.5, 0); await sleep(12000);
  cmd('/scriptevent ne:blocks'); await sleep(6000); shot('blocks');
  await look(201.5, 140, 170.5, 0); await sleep(3000); shot('blocks-30back');
  cmd('/tickingarea remove ne5');
}
