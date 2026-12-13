import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  const shot = (name) => call('screenshot', { width: 1920, height: 1009 }, path.join(outDir, `${name}.png`));
  const cmd = (text) => console.log(text, String(call('send_chat', { text })).trim().slice(0, 120));
  const rate = () => { const t = Date.now(); const tree = String(call('ui_tree', { depth: 60 })); const t2 = Date.now(); return { t, t2, c: [...tree.matchAll(/c(\d+(?:\.\d+)?)/g)].map((m) => m[0]).slice(0, 40), lines: tree.split('\n').filter((l) => /\/l[avd]\b|\bl[avd]\b/.test(l)) }; };
  shot('s0'); await sleep(700); shot('s1'); await sleep(700); shot('s2');
  console.log('rate A', JSON.stringify(rate())); await sleep(10000); console.log('rate B', JSON.stringify(rate()));
  shot('s3');
  cmd('/title @s times 0 200 0');
  for (const a of ['animation.react_confirm_1', 'react_confirm_1', 'animation.success', 'animation.player.attack.rotations', 'animation.player.move.legs']) {
    shot(`a-${a}-pre`);
    cmd(`/title @s title ${a}`);
    for (let i = 0; i < 5; i++) { shot(`a-${a}-${i}`); await sleep(150); }
    await sleep(1500);
  }
  cmd('/title @s clear'); cmd('/title @s reset');
}
