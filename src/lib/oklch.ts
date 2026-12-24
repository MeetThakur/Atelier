export type Oklch = { l: number; c: number; h: number };
export type Oklab = { L: number; a: number; b: number };

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

export function rgbToOklab(r: number, g: number, b: number): Oklab {
  const lr = toLinear(r / 255);
  const lg = toLinear(g / 255);
  const lb = toLinear(b / 255);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  };
}

function linearRgb({ L, a, b }: Oklab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const channel = (v: number) =>
  Math.round(Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, v))))) * 255)
    .toString(16)
    .padStart(2, '0');

export const labToHex = (lab: Oklab): string => `#${linearRgb(lab).map(channel).join('')}`;

export const labToLch = ({ L, a, b }: Oklab): Oklch => ({
  l: L,
  c: Math.hypot(a, b),
  h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360,
});

export function lchToHex({ l, c, h }: Oklch): string {
  const angle = (h * Math.PI) / 180;
  let chroma = c;
  for (let step = 0; step < 24; step++) {
    const lab = { L: l, a: chroma * Math.cos(angle), b: chroma * Math.sin(angle) };
    if (chroma < 0.002 || linearRgb(lab).every((v) => v >= -0.0005 && v <= 1.0005)) return labToHex(lab);
    chroma *= 0.93;
  }
  return labToHex({ L: l, a: 0, b: 0 });
}

export function hexToLch(hex: string): Oklch {
  const value = parseInt(hex.slice(1), 16);
  return labToLch(rgbToOklab((value >> 16) & 255, (value >> 8) & 255, value & 255));
}

export function hexToUnit(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}
