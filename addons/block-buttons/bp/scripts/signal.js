export const SETTLE_TICKS = 3;

export const signal = () => ({ power: 0, since: 0, reported: 0 });

export function read(state, power, tick) {
  if (power !== state.power) {
    state.power = power;
    state.since = tick;
    return undefined;
  }
  if (power === state.reported || tick - state.since < SETTLE_TICKS) return undefined;
  state.reported = power;
  return power || undefined;
}
