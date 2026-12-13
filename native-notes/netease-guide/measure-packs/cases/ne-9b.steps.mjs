import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  const shot = (name) => call('screenshot', { width: 1920, height: 1009 }, path.join(outDir, `${name}.png`));
  const cmd = (text) => console.log(text, String(call('send_chat', { text })).trim().slice(0, 150));
  cmd('/tp @s 303.5 101 334.5 0 25'); await sleep(8000); shot('far-nopack');
  cmd('/tp @s 303.5 101 302.5 0 25'); await sleep(6000); shot('near-nopack');
  cmd('/testforblock 302 100 306 ne5:opq'); await sleep(700); cmd('/testforblock 302 100 306 unknown'); await sleep(700); cmd('/testforblock 302 100 306 info_update'); await sleep(700); cmd('/testforblock 302 100 306 air'); await sleep(1000); shot('near-testfor');
  cmd('/setblock 301 100 306 gold_block'); await sleep(500); cmd('/setblock 305 100 306 gold_block'); await sleep(1500); cmd('/setblock 305 100 306 air destroy'); await sleep(2500); shot('near-after-update');
}
