import path from 'node:path';
export async function steps({ call, sleep, outDir }) {
  for (const text of ['/gamemode creative @s', '/time set noon', '/tp @s 302.5 100 301.5 0 14']) call('send_chat', { text });
  await sleep(7000);
  call('send_chat', { text: '/scriptevent ne:tex t1 tb' }); await sleep(3000);
  call('screenshot', { width: 1920, height: 1009 }, path.join(outDir, 'tex.png'));
  console.log('[alive]', String(call('ui_screen')).trim().slice(0, 100));
}
