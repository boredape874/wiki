import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  const cmd = (text) => { const r = String(call('send_chat', { text })).trim().slice(0, 100); if (!r.startsWith('/')) console.log(text, r); };
  const screen = () => (String(call('ui_screen')).match(/screen:\s*(\S+)/) ?? ['', '?'])[1];
  const B = [['minecraft:chest', 'chest'], ['minecraft:barrel', 'barrel'], ['minecraft:undyed_shulker_box', 'shulker'], ['minecraft:ender_chest', 'ender']];
  const open = async (block) => { cmd(`/scriptevent ne:put ${block}`); await sleep(1800); call('click', { button: 'right', action: 'click', method: 'feed' }); await sleep(1300); };
  const close = async () => { if (!screen().includes('hud_screen')) { call('key', { key: 'escape' }); await sleep(900); } };
  for (const c of ['/time set noon', '/weather clear', '/difficulty peaceful', '/gamemode survival @s', '/tp @s 100 100 100']) cmd(c);
  await sleep(5000);
  const shot = (name) => call('screenshot', { width: 1920, height: 1009 }, path.join(outDir, `${name}.png`));
  shot('pano');
  for (let i = 0; i < 2; i++) for (const c of ['none', 'fall', 'fire', 'magic', 'lava', 'entity_attack', 'projectile', 'entity_explosion', 'contact', 'starve', 'void', 'thorns']) {
    await open('minecraft:chest'); const s = screen();
    cmd(`/damage @s 2 ${c}`); await sleep(1200);
    console.log(`[cause] r${i} ${c}: ${s} -> ${screen()}`);
    cmd('/scriptevent ne:clean'); await close();
  }
  for (let i = 0; i < 2; i++) for (const c of ['none', 'fall', 'entity_attack', 'projectile']) {
    cmd('/scriptevent ne:form'); await sleep(2500); const s = screen();
    cmd(`/damage @s 2 ${c}`); await sleep(1200);
    console.log(`[form] r${i} ${c}: ${s} -> ${screen()}`);
    cmd('/scriptevent ne:clean'); await close();
  }
  cmd('/gamemode creative @s');
}
