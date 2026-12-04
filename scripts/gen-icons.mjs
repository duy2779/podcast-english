// Generates placeholder PNG icons (dark square + accent sound bars) with no dependencies.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const BG = [0x0e, 0x10, 0x13];
const FG = [0x6e, 0xe7, 0xc8];
// Bars in a 64-unit grid: [x, y, w, h], same as public/favicon.svg.
const BARS = [[14, 26, 6, 12], [24, 18, 6, 28], [34, 22, 6, 20], [44, 28, 6, 8]];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) {
    c = (crc ^ b) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function inBar(u, v) {
  return BARS.some(([x, y, w, h]) => {
    if (u < x || u > x + w || v < y || v > y + h) return false;
    const r = w / 2; // rounded ends
    if (v < y + r) return (u - x - r) ** 2 + (v - y - r) ** 2 <= r * r;
    if (v > y + h - r) return (u - x - r) ** 2 + (v - y - h + r) ** 2 <= r * r;
    return true;
  });
}
function png(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const c = inBar(((x + 0.5) / size) * 64, ((y + 0.5) / size) * 64) ? FG : BG;
      raw.set(c, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(new URL(`../public/${name}`, import.meta.url), png(size));
}
console.log('Icons written to public/');
