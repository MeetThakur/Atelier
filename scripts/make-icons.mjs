import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
fs.mkdirSync(outDir, { recursive: true });

const INK = [133, 46, 59];
const PAPER = [255, 249, 241];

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

function encodePNG(size, pixels, channels) {
  const stride = size * channels;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = channels === 4 ? 6 : 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function curve(start, controlA, controlB, end) {
  return Array.from({ length: 13 }, (_, index) => {
    const t = index / 12;
    const u = 1 - t;
    return start.map((coordinate, axis) =>
      u ** 3 * coordinate + 3 * u ** 2 * t * controlA[axis] +
      3 * u * t ** 2 * controlB[axis] + t ** 3 * end[axis]
    );
  });
}

const hook = [
  ...curve([0.421, 0.278], [0.421, 0.187], [0.563, 0.182], [0.574, 0.267]),
  ...curve([0.574, 0.267], [0.584, 0.331], [0.500, 0.331], [0.500, 0.390]).slice(1),
];

const paths = [
  hook,
  [[0.221, 0.737], [0.500, 0.390], [0.779, 0.737]],
  [[0.336, 0.594], [0.664, 0.594]],
];

const segments = paths.flatMap((points) => points.slice(1).map(([x, y], index) => {
  const [startX, startY] = points[index];
  const dx = x - startX;
  const dy = y - startY;
  return { startX, startY, dx, dy, lengthSquared: dx * dx + dy * dy };
}));

function distanceSquared(x, y, segment) {
  const { startX, startY, dx, dy, lengthSquared } = segment;
  const offsetX = x - startX;
  const offsetY = y - startY;
  const projection = Math.max(0, Math.min(1, (offsetX * dx + offsetY * dy) / lengthSquared));
  return (offsetX - projection * dx) ** 2 + (offsetY - projection * dy) ** 2;
}

function drawMark(size, { background, scale }, channels) {
  const pixels = Buffer.alloc(size * size * channels);
  for (let py = 0; py < size; py++) {
    const y = ((py + 0.5) / size - 0.5) / scale + 0.475;
    for (let px = 0; px < size; px++) {
      const x = ((px + 0.5) / size - 0.5) / scale + 0.5;
      let coverage = 0;
      if (x > 0.19 && x < 0.81 && y > 0.17 && y < 0.77) {
        let nearest = Infinity;
        for (const segment of segments) {
          nearest = Math.min(nearest, distanceSquared(x, y, segment));
        }
        coverage = Math.max(0, Math.min(1, (0.022 - Math.sqrt(nearest)) * size * scale + 0.5));
      }
      const offset = (py * size + px) * channels;
      for (let channel = 0; channel < PAPER.length; channel++) {
        pixels[offset + channel] = background
          ? Math.round(background[channel] * (1 - coverage) + PAPER[channel] * coverage)
          : PAPER[channel];
      }
      if (!background) pixels[offset + 3] = Math.round(coverage * 255);
    }
  }
  return pixels;
}

function writeMark(name, size, options) {
  const channels = options.background ? 3 : 4;
  fs.writeFileSync(path.join(outDir, name), encodePNG(size, drawMark(size, options, channels), channels));
}

writeMark('icon.png', 1024, { background: INK, scale: 1.07 });
writeMark('adaptive-icon.png', 1024, { background: null, scale: 0.88 });
writeMark('splash-icon.png', 512, { background: null, scale: 1.12 });
writeMark('atelier-mark.png', 256, { background: null, scale: 1.49 });
console.log('assets written to', outDir);
