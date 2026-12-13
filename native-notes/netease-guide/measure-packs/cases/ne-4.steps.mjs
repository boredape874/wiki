import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  const cmd = (text) => { const r = String(call('send_chat', { text })).trim().slice(0, 100); if (!r.startsWith('/')) console.log(text, r); };
  const screen = () => (String(call('ui_screen')).match(/screen:\s*(\S+)/) ?? ['', '?'])[1];
  const B = [['minecraft:chest', 'chest'], ['minecraft:barrel', 'barrel'], ['minecraft:undyed_shulker_box', 'shulker'], ['minecraft:ender_chest', 'ender']];
  const open = async (block) => { cmd(`/scriptevent ne:put ${block}`); await sleep(1800); call('click', { button: 'right', action: 'click', method: 'feed' }); await sleep(1300); };
  const close = async () => { if (!screen().includes('hud_screen')) { call('key', { key: 'escape' }); await sleep(900); } };
  for (const c of ['/time set noon', '/weather clear', '/difficulty peaceful', '/gamemode survival @s', '/tp @s 100 100 100']) cmd(c);
  await sleep(5000);
  for (let i = 0; i < 4; i++) for (const [block, name] of i % 2 ? [...B].reverse() : B) {
    await open(block);
    const s = screen();
    call('key', { key: '2' }); await sleep(500);
    cmd(`/scriptevent ne:state ${name}-r${i}-${s}`); await sleep(300);
    await close();
  }
  for (let i = 0; i < 2; i++) for (const [block, name] of B) for (const [tag, dmg] of [['cmd-default', '/damage @s 2'], ['cmd-entity_attack', '/damage @s 2 entity_attack'], ['script-none', '/scriptevent ne:hurt'], ['script-entityAttack', '/scriptevent ne:hit']]) {
    await open(block);
    const s = screen();
    cmd(dmg); await sleep(1200);
    console.log(`[close] r${i} ${name} ${tag}: ${s} -> ${screen()}`);
    cmd(`/scriptevent ne:state dmg-${name}-${tag}`); await sleep(200);
    cmd('/scriptevent ne:clean');
    await close();
  }
  cmd('/difficulty easy');
  for (const [block, name] of B) {
    await open(block);
    const s = screen();
    cmd('/scriptevent ne:husk'); await sleep(4000);
    console.log(`[husk] ${name}: ${s} -> ${screen()}`);
    cmd(`/scriptevent ne:state husk-${name}`); await sleep(200);
    cmd('/scriptevent ne:clean');
    await close();
  }
  cmd('/difficulty peaceful'); cmd('/gamemode creative @s');
}
