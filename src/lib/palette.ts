import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { decodeBase64, decodePng } from './png';
import { hexToLch, labToHex, rgbToOklab, type Oklab } from './oklch';

export type Swatch = { hex: string; share: number };
export type PiecePalette = { main: string; swatches: Swatch[]; cutout: boolean; ratio: number };

const SAMPLE_WIDTH = 28;
const CLUSTERS = 4;

type Weighted = Oklab & { w: number };

const distance = (p: Oklab, q: Oklab) => (p.L - q.L) ** 2 * 0.6 + (p.a - q.a) ** 2 * 2 + (p.b - q.b) ** 2 * 2;

function cluster(points: Weighted[]): Swatch[] {
  const centers: Oklab[] = [points[Math.floor(points.length / 2)]];
  while (centers.length < CLUSTERS) {
    let farthest = points[0];
    let best = -1;
    for (const point of points) {
      const nearest = Math.min(...centers.map((center) => distance(point, center)));
      if (nearest > best) {
        best = nearest;
        farthest = point;
      }
    }
    if (best < 0.0006) break;
    centers.push(farthest);
  }

  let sums = centers.map(() => ({ L: 0, a: 0, b: 0, w: 0 }));
  for (let round = 0; round < 8; round++) {
    sums = centers.map(() => ({ L: 0, a: 0, b: 0, w: 0 }));
    for (const point of points) {
      let index = 0;
      let best = Infinity;
      centers.forEach((center, i) => {
        const d = distance(point, center);
        if (d < best) {
          best = d;
          index = i;
        }
      });
      const sum = sums[index];
      sum.L += point.L * point.w;
      sum.a += point.a * point.w;
      sum.b += point.b * point.w;
      sum.w += point.w;
    }
    sums.forEach((sum, i) => {
      if (sum.w > 0) centers[i] = { L: sum.L / sum.w, a: sum.a / sum.w, b: sum.b / sum.w };
    });
  }

  const total = sums.reduce((acc, sum) => acc + sum.w, 0) || 1;
  return centers
    .map((center, i) => ({ hex: labToHex(center), share: sums[i].w / total }))
    .filter((swatch) => swatch.share > 0.04)
    .sort((x, y) => y.share - x.share);
}

function pickMain(swatches: Swatch[]): string {
  let main = swatches[0].hex;
  let best = 0;
  for (const { hex, share } of swatches) {
    const score = share * (0.42 + Math.min(hexToLch(hex).c, 0.16) * 5);
    if (score > best) {
      best = score;
      main = hex;
    }
  }
  return main;
}

export async function readPalette(uri: string): Promise<PiecePalette | null> {
  try {
    const rendered = await ImageManipulator.manipulate(uri).resize({ width: SAMPLE_WIDTH }).renderAsync();
    const saved = await rendered.saveAsync({ format: SaveFormat.PNG, base64: true });
    if (!saved.base64) return null;
    const image = decodePng(decodeBase64(saved.base64));
    if (!image) return null;

    const { pixels, channels, width, height } = image;
    const points: Weighted[] = [];
    let clear = 0;
    for (let i = 0; i < pixels.length; i += channels) {
      const gray = channels < 3;
      const alpha = channels === 4 ? pixels[i + 3] : channels === 2 ? pixels[i + 1] : 255;
      if (alpha < 90) {
        clear++;
        continue;
      }
      const r = pixels[i];
      points.push({ ...rgbToOklab(r, gray ? r : pixels[i + 1], gray ? r : pixels[i + 2]), w: alpha / 255 });
    }
    if (points.length === 0) return null;

    const swatches = cluster(points);
    if (swatches.length === 0) return null;
    return {
      main: pickMain(swatches),
      swatches,
      cutout: clear / (width * height) > 0.04,
      ratio: width / height,
    };
  } catch {
    return null;
  }
}

export const COLOR_NAMES = [
  'Black', 'Grey', 'White', 'Cream', 'Tan', 'Brown', 'Burgundy', 'Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Navy', 'Purple', 'Pink',
] as const;
export type ColorName = (typeof COLOR_NAMES)[number];

export function colorName(hex: string): ColorName {
  const { l, c, h } = hexToLch(hex);
  if (l < 0.28 && c < 0.03) return 'Black';
  if (h >= 28 && h < 115 && c >= 0.008 && c < 0.055 && l > 0.77) return l > 0.95 ? 'White' : 'Cream';
  if (c < 0.026) return l > 0.88 ? 'White' : l < 0.28 ? 'Black' : 'Grey';
  if (h >= 345 || h < 34) {
    if (l < 0.42) return 'Burgundy';
    return l > 0.7 || h >= 345 ? 'Pink' : 'Red';
  }
  if (h < 75) {
    if (l < 0.56) return 'Brown';
    return c < 0.1 ? 'Tan' : 'Orange';
  }
  if (h < 112) return c < 0.075 ? (l < 0.56 ? 'Brown' : 'Tan') : 'Yellow';
  if (h < 170) return 'Green';
  if (h < 220) return 'Teal';
  if (h < 288) return l < 0.31 || (l < 0.4 && c < 0.12) ? 'Navy' : 'Blue';
  if (h < 325) return 'Purple';
  return l < 0.42 ? 'Burgundy' : 'Pink';
}

export function colorOrder(hex: string): number {
  const { l, c, h } = hexToLch(hex);
  if (c < 0.026) return 1000 + (1 - l) * 100;
  return Math.floor(((h + 10) % 360) / 24) * 10 + (1 - l) * 9;
}
