// Coordinates use X east and Z south. Both renderers share the same 0..90 units.
export const tracks = {
  A: [[.16,.24],[.35,.14],[.64,.14],[.85,.32],[.79,.58],[.88,.75],[.71,.87],[.51,.72],[.29,.86],[.12,.68],[.20,.47]],
  B: [[.13,.33],[.26,.13],[.48,.21],[.72,.12],[.88,.28],[.76,.45],[.54,.42],[.48,.59],[.78,.64],[.83,.83],[.55,.88],[.28,.79],[.13,.57],[.31,.46]]
};

export function point(key, phase) {
  const path = tracks[key];
  const u = ((phase % 1 + 1) % 1) * path.length;
  const i = Math.floor(u), t = u-i;
  const at = j => path[(i+j+path.length)%path.length];
  return [0,1].map(axis => {
    const [a,b,c,d] = [-1,0,1,2].map(k => at(k)[axis]);
    return b + .5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d)));
  });
}

export function classify(id) {
  if (!id) return 'u';
  if (/water|ice/.test(id)) return 'w';
  if (/lava|magma/.test(id)) return 'l';
  if (/snow|quartz/.test(id)) return 's';
  if (/sand|terracotta/.test(id)) return 'd';
  if (/leaves|log|wood/.test(id)) return 'f';
  if (/grass|moss|dirt|flower|fern/.test(id)) return 'g';
  return 'r';
}

export function encode(mode, dots, cells='') {
  const digits = Array.from({length:4}, (_,i) =>
    dots[i] ? dots[i].map(n=>String(n).padStart(2,'0')).join('') : '9999').join('');
  return 'P7:' + mode + digits + cells;
}
