import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
fs.mkdirSync(outDir, { recursive: true });

const INK = [17, 17, 17];
const LIME = [198, 244, 50];
const PINK = [255, 122, 182];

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

const ARM = 0.3;
const THICK = 0.078;
const BORDER = 0.026;
const SHADOW = 0.042;
const TILT = (-12 * Math.PI) / 180;

const arms = [0, 1, 2].map((index) => {
  const angle = TILT + (index * Math.PI) / 3 + Math.PI / 2;
  return [Math.cos(angle) * ARM, Math.sin(angle) * ARM];
});

function asterisk(x, y) {
  let nearest = Infinity;
  for (const [ax, ay] of arms) {
    const t = Math.max(-1, Math.min(1, (x * ax + y * ay) / (ARM * ARM)));
    nearest = Math.min(nearest, Math.hypot(x - t * ax, y - t * ay));
  }
  return nearest - THICK;
}

function cover(distance, pixel) {
  return Math.max(0, Math.min(1, 0.5 - distance / pixel));
}

function over(base, color, alpha) {
  const outAlpha = alpha + base[3] * (1 - alpha);
  if (outAlpha === 0) return [0, 0, 0, 0];
  return [
    ...[0, 1, 2].map((i) => (color[i] * alpha + base[i] * base[3] * (1 - alpha)) / outAlpha),
    outAlpha,
  ];
}

function render(size, { background, scale, silhouette }) {
  const pixels = Buffer.alloc(size * size * 4);
  const pixel = 1 / (size * scale);
  const shift = silhouette ? 0 : SHADOW / 2;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = ((px + 0.5) / size - 0.5) / scale + shift;
      const y = ((py + 0.5) / size - 0.5) / scale + shift;
      let color = background ? [...background, 1] : [0, 0, 0, 0];
      if (silhouette) {
        color = over(color, INK, cover(asterisk(x, y) - BORDER, pixel));
      } else {
        color = over(color, INK, cover(asterisk(x - SHADOW, y - SHADOW) - BORDER, pixel));
        const d = asterisk(x, y);
        color = over(color, INK, cover(d - BORDER, pixel));
        color = over(color, PINK, cover(d, pixel));
      }
      const offset = (py * size + px) * 4;
      pixels[offset] = Math.round(color[0]);
      pixels[offset + 1] = Math.round(color[1]);
      pixels[offset + 2] = Math.round(color[2]);
      pixels[offset + 3] = Math.round(color[3] * 255);
    }
  }
  return pixels;
}

function write(name, size, options) {
  fs.writeFileSync(path.join(outDir, name), encodePNG(size, render(size, options)));
}

write('icon.png', 1024, { background: LIME, scale: 0.82 });
write('adaptive-icon.png', 1024, { background: null, scale: 0.56 });
write('splash-icon.png', 512, { background: null, scale: 1.18 });
write('atelier-mark.png', 256, { background: null, scale: 1.22, silhouette: true });
console.log('assets written to', outDir);
