import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  const shot = (name) => call('screenshot', { width: 1920, height: 1009 }, path.join(outDir, `${name}.png`));
  const cmd = (text) => { const r = String(call('send_chat', { text })).trim().slice(0, 100); if (!r.startsWith('/')) console.log(text, r); };
  const screen = () => String(call('ui_screen')).trim().replace(/\s+/g, ' ').slice(0, 160);
  shot('s0'); await sleep(800); shot('s1'); await sleep(800); shot('s2');
  for (const c of ['/time set noon', '/weather clear', '/difficulty peaceful', '/gamemode survival @s', '/tp @s 100 100 100']) cmd(c);
  await sleep(6000);
  for (const [block, name] of [['minecraft:chest', 'chest'], ['minecraft:barrel', 'barrel'], ['minecraft:undyed_shulker_box', 'shulker'], ['minecraft:ender_chest', 'ender']]) {
    cmd(`/scriptevent ne:put ${block}`);
    await sleep(2500);
    call('click', { button: 'right', action: 'click', method: 'feed' });
    await sleep(2000);
    console.log(`[${name}] opened`, screen());
    shot(`${name}-open`);
    cmd(`/scriptevent ne:state ${name}-before`);
    call('key', { key: '1' }); await sleep(600);
    cmd(`/scriptevent ne:state ${name}-after-key1`);
    call('hold_key', { key: 's', duration: 800 }); await sleep(1500);
    cmd(`/scriptevent ne:state ${name}-after-s`);
    await sleep(500);
    console.log(`[${name}] before hurt`, screen());
    cmd('/scriptevent ne:hurt');
    await sleep(1500);
    console.log(`[${name}] after hurt`, screen());
    shot(`${name}-hurt`);
    cmd('/scriptevent ne:hit'); await sleep(1500);
    console.log(`[${name}] after entityAttack`, screen());
    cmd('/damage @s 2 entity_attack'); await sleep(1500);
    console.log(`[${name}] after /damage`, screen());
    cmd('/difficulty easy'); cmd('/scriptevent ne:husk'); await sleep(5000);
    cmd(`/scriptevent ne:state ${name}-after-husk`);
    console.log(`[${name}] after husk`, screen());
    cmd('/scriptevent ne:clean'); cmd('/difficulty peaceful'); await sleep(800);
    if (!screen().includes('hud_screen')) { call('key', { key: 'escape' }); await sleep(1500); }
    console.log(`[${name}] end`, screen());
  }
  shot('chat');
  cmd('/gamemode creative @s');
}
