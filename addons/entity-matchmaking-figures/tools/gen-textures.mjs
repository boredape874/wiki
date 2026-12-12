import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { ORE, KIND } from "../../_shared/ore-ui.mjs";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "rp", "textures", "ui", "emf");

const PIP = 14;
const FIGURE = [42, 41];
const ROW = [120, 34];
const BAR = [168, 4];

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

function png(image) {
  const { width, height, pixels } = image;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    pixels.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const rgb = (hex, alpha = 255) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), alpha];
const ore = (color, alpha = 255) => [...color.map((v) => Math.round(v * 255)), alpha];
const mix = ([r, g, b, a], [r2, g2, b2], t) => [Math.round(r + (r2 - r) * t), Math.round(g + (g2 - g) * t), Math.round(b + (b2 - b) * t), a];
const CLEAR = [0, 0, 0, 0];

function canvas(width, height) {
  const image = { width, height, pixels: Buffer.alloc(width * height * 4) };
  image.set = (x, y, color) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    image.pixels.set(color, (y * width + x) * 4);
  };
  image.rect = (x0, y0, w, h, color) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) image.set(x, y, color);
  };
  image.frame = (x0, y0, w, h, t, color) => {
    image.rect(x0, y0, w, t, color);
    image.rect(x0, y0 + h - t, w, t, color);
    image.rect(x0, y0, t, h, color);
    image.rect(x0 + w - t, y0, t, h, color);
  };
  image.round = () => {
    for (const [x, y] of [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]]) image.set(x, y, CLEAR);
  };
  image.draw = (rows, x0, y0, color) =>
    rows.forEach((row, y) => [...row].forEach((bit, x) => bit === "1" && image.set(x0 + x, y0 + y, color)));
  return image;
}

const CHECK = ["00000001", "00000011", "10000110", "11001100", "01111000", "00110000"];
const CROSS = ["1100011", "0110110", "0011100", "0011100", "0110110", "1100011"];

// Ore UI raised square: outline, face, 1 px top shine, 2 px bottom shadow. Corners are square.
function pip(tone, glyph, glyphColor, gx, gy) {
  const image = canvas(PIP, PIP);
  image.rect(0, 0, PIP, PIP, ore(ORE.outline));
  image.rect(1, 1, PIP - 2, PIP - 2, ore(tone.face));
  image.rect(1, PIP - 3, PIP - 2, 2, ore(tone.shadow));
  image.rect(1, 1, PIP - 3, 1, mix(ore(tone.face), [255, 255, 255], 0.2));
  image.draw(glyph, gx, gy, ore(glyphColor));
  return image;
}

// Figure places, 1 px in from the cell edge so neighbours keep a gap. An empty place is a well,
// a member an Ore UI card, and you a card with a highlight ring.
function emptyFigure() {
  const [w, h] = FIGURE;
  const image = canvas(w, h);
  image.rect(1, 1, w - 2, h - 2, ore(ORE.outline));
  image.rect(2, 2, w - 4, h - 4, ore(ORE.well));
  image.rect(2, 2, w - 4, 2, ore(ORE.wellInset));
  return image;
}

function cardFigure(ring, fill) {
  const [w, h] = FIGURE;
  const image = canvas(w, h);
  image.rect(1, 1, w - 2, h - 2, ore(ORE.outline));
  image.rect(2, 2, w - 4, h - 4, ring);
  image.rect(3, 3, w - 6, h - 6, fill);
  return image;
}

// Row state drawn over the Ore UI card of a game row: a 1 px ring just inside the card outline and a faint tint.
function rowFrame(color, alpha) {
  const [w, h] = ROW;
  const image = canvas(w, h);
  image.rect(2, 2, w - 4, h - 4, ore(color, alpha));
  image.frame(1, 1, w - 2, h - 2, 1, ore(color));
  return image;
}

function dot() {
  const image = canvas(6, 6);
  image.rect(0, 0, 6, 6, ore(ORE.outline));
  image.rect(1, 1, 4, 4, ore(ORE.pastel.green));
  return image;
}

function track() {
  const image = canvas(...BAR);
  image.rect(0, 0, ...BAR, ore(ORE.wellInset));
  image.rect(0, 0, BAR[0], 1, ore(ORE.outline));
  return image;
}

function fill() {
  const image = canvas(...BAR);
  image.rect(0, 0, ...BAR, ore(KIND.colored.face));
  image.rect(0, 0, BAR[0], 1, ore(KIND.colored.edge));
  image.rect(0, BAR[1] - 1, BAR[0], 1, ore(KIND.colored.shadow));
  return image;
}

function launcher() {
  const image = canvas(16, 16);
  image.rect(1, 1, 14, 14, rgb("#2b2f3a"));
  image.frame(0, 0, 16, 16, 1, rgb("#12141a"));
  image.round();
  for (let y = 0; y < 8; y++) {
    const w = y < 4 ? y + 1 : 8 - y;
    image.rect(6, 4 + y, w * 2 - 1, 1, rgb("#4fd16b"));
  }
  return image;
}

const textures = {
  figure_empty: emptyFigure(),
  figure_member: cardFigure(ore(ORE.cardOutline), ore(ORE.card)),
  figure_you: cardFigure(ore(ORE.highlight), mix(ore(ORE.card), ore(ORE.highlight), 0.15)),
  pip_accepted: pip(KIND.colored, CHECK, ORE.white, 3, 3),
  pip_declined: pip(KIND.destructive, CROSS, ORE.white, 3, 3),
  row_selected: rowFrame(ORE.white, 20),
  row_queued: rowFrame(ORE.pastel.green, 30),
  dot: dot(),
  bar_track: track(),
  bar_fill: fill(),
  launcher: launcher(),
};

mkdirSync(outDir, { recursive: true });
for (const [name, image] of Object.entries(textures)) writeFileSync(join(outDir, `${name}.png`), png(image));
console.log(`wrote ${Object.keys(textures).length} textures to ${outDir}`);
