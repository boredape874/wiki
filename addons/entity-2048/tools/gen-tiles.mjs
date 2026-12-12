import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { ORE, KIND } from "../../_shared/ore-ui.mjs";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "rp", "textures", "ui", "e2048");

const TILE = 56;
const CELL = 30;
const BOARD = CELL * 4 + 4;

const FONT = {
  0: ["111", "101", "101", "101", "111"],
  1: ["010", "110", "010", "010", "111"],
  2: ["111", "001", "111", "100", "111"],
  3: ["111", "001", "111", "001", "111"],
  4: ["101", "101", "111", "001", "001"],
  5: ["111", "100", "111", "001", "111"],
  6: ["111", "100", "111", "101", "111"],
  7: ["111", "001", "010", "010", "010"],
  8: ["111", "101", "111", "101", "111"],
  9: ["111", "101", "111", "001", "111"],
};

// Tile faces from the Ore UI palette, light to strong. Light faces take dark text.
const TILES = [
  { fill: KIND.general.face, text: ORE.textDark },
  { fill: KIND.off.face, text: ORE.text },
  { fill: ORE.vibrant.orange, text: ORE.text },
  { fill: ORE.pastel.orange, text: ORE.textDark },
  { fill: ORE.vibrant.red, text: ORE.text },
  { fill: ORE.pastel.red, text: ORE.textDark },
  { fill: KIND.warning.face, text: ORE.textDark },
  { fill: ORE.vibrant.green, text: ORE.text },
  { fill: ORE.pastel.green, text: ORE.textDark },
  { fill: ORE.vibrant.blue, text: ORE.text },
  { fill: ORE.highlight, text: ORE.textDark },
  { fill: ORE.vibrant.purple, text: ORE.text },
  { fill: ORE.vibrant.pink, text: ORE.text },
];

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

const rgba = (color, alpha = 255) => [...color.map((v) => Math.round(v * 255)), alpha];
const mix = ([r, g, b, a], [r2, g2, b2], t) => [Math.round(r + (r2 - r) * t), Math.round(g + (g2 - g) * t), Math.round(b + (b2 - b) * t), a];
const shade = ([r, g, b, a], f) => [Math.round(r * f), Math.round(g * f), Math.round(b * f), a];

function canvas(width, height) {
  const image = { width, height, pixels: Buffer.alloc(width * height * 4) };
  image.set = (x, y, color) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    image.pixels.set(color, (y * width + x) * 4);
  };
  image.rect = (x0, y0, w, h, color) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) image.set(x, y, color);
  };
  return image;
}

// Ore UI raised button at 2 texture px per GUI px: 1 px outline, face, 1 px top and left shine,
// 1 px lighter right and bottom edge and a 2 px darker bottom shadow. Corners are square.
function oreTile(image, fill) {
  const p = 2;
  const size = image.width;
  image.rect(0, 0, size, size, rgba(ORE.outline));
  image.rect(p, p, size - 2 * p, size - 2 * p, fill);
  image.rect(p, size - 3 * p, size - 2 * p, 2 * p, shade(fill, 0.6));
  const edge = mix(fill, [255, 255, 255], 0.25);
  image.rect(size - 2 * p, p, p, size - 4 * p, edge);
  image.rect(p, size - 4 * p, size - 3 * p, p, edge);
  const shine = mix(fill, [255, 255, 255], 0.2);
  image.rect(p, p, size - 3 * p, p, shine);
  image.rect(p, 2 * p, p, size - 6 * p, shine);
}

function digits(image, text, color, shadow) {
  const scale = text.length <= 2 ? 5 : text.length === 3 ? 4 : 3;
  const width = text.length * 3 * scale + (text.length - 1) * scale;
  const x0 = Math.floor((image.width - width) / 2);
  const y0 = Math.floor((image.height - 4 - 5 * scale) / 2);
  const draw = (dx, dy, c) =>
    [...text].forEach((ch, i) =>
      FONT[ch].forEach((row, y) =>
        [...row].forEach((bit, x) => {
          if (bit === "1") image.rect(x0 + dx + (i * 4 + x) * scale, y0 + dy + y * scale, scale, scale, c);
        }),
      ),
    );
  if (shadow) draw(Math.max(1, scale / 2) | 0, Math.max(1, scale / 2) | 0, shadow);
  draw(0, 0, color);
}

function tile(exp) {
  const { fill, text } = TILES[exp - 1];
  const image = canvas(TILE, TILE);
  const base = rgba(fill);
  oreTile(image, base);
  const color = rgba(text);
  const lightText = color.slice(0, 3).reduce((a, b) => a + b, 0) > 384;
  digits(image, String(2 ** exp), color, lightText && shade(base, 0.55));
  return image;
}

// The board is an Ore UI well: outline, #313233 body with a darker top inset, and a recessed pit per cell.
function board() {
  const image = canvas(BOARD, BOARD);
  image.rect(0, 0, BOARD, BOARD, rgba(ORE.outline));
  image.rect(1, 1, BOARD - 2, BOARD - 2, rgba(ORE.well));
  image.rect(1, 1, BOARD - 2, 2, rgba(ORE.wellInset));
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = 3 + c * CELL;
      const y = 3 + r * CELL;
      image.rect(x, y, 28, 28, rgba(ORE.outline));
      image.rect(x + 1, y + 1, 26, 26, rgba(ORE.wellInset));
    }
  }
  return image;
}

mkdirSync(outDir, { recursive: true });
for (let exp = 1; exp <= TILES.length; exp++) writeFileSync(join(outDir, `t${exp}.png`), png(tile(exp)));
writeFileSync(join(outDir, "board.png"), png(board()));
console.log(`wrote ${TILES.length + 1} textures to ${outDir}`);
