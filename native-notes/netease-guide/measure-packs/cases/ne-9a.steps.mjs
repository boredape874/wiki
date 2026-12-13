import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  const shot = (name) => call('screenshot', { width: 1920, height: 1009 }, path.join(outDir, `${name}.png`));
  const cmd = (text) => console.log(text, String(call('send_chat', { text })).trim().slice(0, 150));
  cmd('/gamemode creative @s'); cmd('/tickingarea add 288 100 288 320 100 352 ne9 true'); cmd('/scriptevent ne:clean');
  cmd('/tp @s 303.5 101 302.5 0 25'); await sleep(8000);
  cmd('/fill 292 99 298 312 99 316 smooth_stone'); cmd('/fill 292 100 298 312 108 316 air'); cmd('/fill 292 99 330 312 99 348 smooth_stone'); cmd('/fill 292 100 330 312 108 348 air'); await sleep(1000);
  cmd('/scriptevent ne:p19 placed'); await sleep(3000); shot('near');
  cmd('/tp @s 303.5 101 334.5 0 25'); await sleep(4000); shot('far'); await sleep(3000);
}
