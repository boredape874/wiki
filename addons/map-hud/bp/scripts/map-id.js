export const MAP_BLOCKS = 128;
const IDS_PER_MAP = 5n;

export const mapIdBetween = (before, after) => (after - before === IDS_PER_MAP + 1n ? before + 1n : undefined);

export const mapCenter = (value) => Math.floor((value + MAP_BLOCKS / 2) / MAP_BLOCKS) * MAP_BLOCKS;

const inside = (value, center) => value >= center - MAP_BLOCKS / 2 && value < center + MAP_BLOCKS / 2;

export const covers = (map, dimension, { x, z }) => map.dimension === dimension && inside(x, map.x) && inside(z, map.z);

const digits = (value, center) => String(Math.floor(value - center) + MAP_BLOCKS / 2).padStart(3, "0");

export const frame = (map, { x, z }) => `MH:${digits(x, map.x)}${digits(z, map.z)}map/${map.id}_0`;
