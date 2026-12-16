export function* run(policy, workload) {
  const values = new Uint32Array(500);
  const shown = values.slice();
  const polling = policy === 'poll' || policy === 'rotate';
  const pending = new Set();
  const since = new Map();
  let peak = 0, total = 0, maxAge = 0, staleTicks = 0;
  for (let t = 0; t < 400; t++) {
    function change(i, notify = true) {
      values[i]++;
      if (!since.has(i)) since.set(i, t);
      if (notify && !polling) pending.add(i);
    }
    if (workload === 'sparse' && t % 4 === 0) change(t / 4 * 5);
    if (workload === 'burst' && t === 102)
      for (let i = 0; i < 500; i++) { change(i); change(i); }
    if (workload === 'hot' && t < 300)
      for (let i = 0; i < 500; i++) change(i);
    if (workload === 'miss' && t === 101) change(0, false);

    const reads = new Set();
    if (policy === 'poll' && t % 5 === 4)
      for (let i = 0; i < 500; i++) reads.add(i);
    if (policy === 'rotate')
      for (let p = t % 5; p < 100; p += 5)
        for (let j = 0; j < 5; j++) reads.add(p * 5 + j);
    if (!polling) {
      // Player slot p is fully refreshed once per 100 ticks.
      for (let j = 0; j < 5; j++) reads.add((t % 100) * 5 + j);
      for (const i of pending) {
        if (policy === 'instant' || Math.floor(i / 5) % 5 === t % 5) reads.add(i);
      }
    }
    for (const i of reads) {
      shown[i] = values[i];
      pending.delete(i);
      if (since.has(i)) maxAge = Math.max(maxAge, t - since.get(i));
      since.delete(i);
    }
    staleTicks += since.size;
    peak = Math.max(peak, reads.size);
    total += reads.size;
    yield {tick:t, label:'reads=' + reads.size + ' stale=' + since.size};
  }
  if (pending.size || shown.some((v,i) => v !== values[i])) throw Error('Stale final state');
  return {workload, policy, total, peak, maxAge, staleTicks};
}
