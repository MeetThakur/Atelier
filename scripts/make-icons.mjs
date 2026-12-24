import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
fs.mkdirSync(outDir, { recursive: true });

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(size, pixels) {
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const GROUND = [20, 20, 20];
const BANDS = [
  { until: 0.39, color: [242, 233, 215] },
  { until: 0.83, color: [45, 77, 160] },
  { until: 1, color: [203, 128, 62] },
];
const SAMPLES = 4;

function bandAt(x, y, box) {
  const { left, top, width, height } = box;
  if (x < left || x >= left + width || y < top || y >= top + height) return null;
  if (Math.hypot(x - (left + width / 2), y - top) < width * 0.21) return null;
  return BANDS.find((band) => (y - top) / height < band.until).color;
}

function draw(size, scale, ground) {
  const height = size * scale;
  const width = height * 0.8;
  const box = { left: (size - width) / 2, top: (size - height) / 2, width, height };
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SAMPLES; sy++) {
        for (let sx = 0; sx < SAMPLES; sx++) {
          const color = bandAt(x + (sx + 0.5) / SAMPLES, y + (sy + 0.5) / SAMPLES, box) ?? ground;
          if (!color) continue;
          r += color[0];
          g += color[1];
          b += color[2];
          a += 1;
        }
      }
      if (a === 0) continue;
      const at = (y * size + x) * 4;
      pixels[at] = Math.round(r / a);
      pixels[at + 1] = Math.round(g / a);
      pixels[at + 2] = Math.round(b / a);
      pixels[at + 3] = Math.round((a / (SAMPLES * SAMPLES)) * 255);
    }
  }
  return encodePNG(size, pixels);
}

fs.writeFileSync(path.join(outDir, 'icon.png'), draw(1024, 0.56, GROUND));
fs.writeFileSync(path.join(outDir, 'adaptive-icon.png'), draw(1024, 0.42, null));
fs.writeFileSync(path.join(outDir, 'splash-icon.png'), draw(512, 0.9, null));
