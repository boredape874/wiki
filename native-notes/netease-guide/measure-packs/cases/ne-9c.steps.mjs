import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  const shot = (name) => call('screenshot', { width: 1920, height: 1009 }, path.join(outDir, `${name}.png`));
  const cmd = (text) => console.log(text, String(call('send_chat', { text })).trim().slice(0, 150));
  cmd('/tp @s 303.5 101 302.5 0 25'); await sleep(8000); shot('near-back'); cmd('/scriptevent ne:r19 back'); await sleep(1000);
  cmd('/tp @s 303.5 101 334.5 0 25'); await sleep(4000); shot('far-back'); cmd('/tickingarea remove ne9');
}
