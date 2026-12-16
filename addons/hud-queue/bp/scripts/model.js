export function* simulate(policy, samplePeriod, alertPeriod) {
  const channels = ['hp', 'mp', 'armor', 'food', 'xp'];
  const fifo = [], pending = new Map(), last = new Map(), received = new Map();
  let cursor = 0;
  function next() {
    if (policy === 'fifo') return fifo.shift();
    if (policy === 'latest') return pending.entries().next().value;
    // A fixed cursor survives refreshes that reinsert multiple keys together.
    for (let i = 0; i < channels.length; i++) {
      const key = channels[cursor];
      cursor = (cursor + 1) % channels.length;
      if (pending.has(key)) return [key, pending.get(key)];
    }
    throw Error('unregistered channel');
  }
  let peak = 0, stale = 0, sent = 0, worstAge = 0;
  const length = () => policy === 'fifo' ? fifo.length : pending.size;
  for (let tick = 0; tick < 400; tick++) {
    if (tick % samplePeriod === 0) {
      for (const channel of channels) {
        last.set(channel, tick);
        if (policy === 'fifo') fifo.push([channel, tick]);
        // Updating an existing key preserves its place in the rotation.
        else pending.set(channel, tick);
      }
    }
    peak = Math.max(peak, length());
    if (!length() || (alertPeriod && tick % alertPeriod === 0)) {
      yield {tick, label: 'alert'};
      continue;
    }
    const [key, sampled] = next();
    pending.delete(key);
    if (sampled < last.get(key)) stale++;
    received.set(key, (received.get(key) ?? 0) + 1);
    worstAge = Math.max(worstAge, tick - sampled);
    sent++;
    yield {tick, label: key + '@' + sampled + ' pending=' + length()};
  }
  if (received.size !== channels.length) throw Error('Missing channel');
  return { policy, samplePeriod, alertPeriod, peak, backlog: length(), sent, stale, worstAge,
    minPerChannel: Math.min(...received.values()), maxPerChannel: Math.max(...received.values()) };
}
