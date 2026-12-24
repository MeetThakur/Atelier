import { hexToLch, lchToHex } from './oklch';

export type Tones = {
  stage: string;
  tile: string;
  ink: string;
  ink2: string;
  veil: string;
  shape: string;
};

const NEUTRAL_CHROMA = 0.026;
const cache = new Map<string, Tones>();

export function tonesFrom(hex: string | null | undefined, dark: boolean): Tones {
  const key = `${hex ?? ''}${dark ? 'd' : 'l'}`;
  const known = cache.get(key);
  if (known) return known;

  const source = hex ? hexToLch(hex) : { l: 0.6, c: 0, h: 90 };
  const neutral = source.c < NEUTRAL_CHROMA;
  const h = source.h > 248 && source.h < 296 ? 248 + (source.h - 248) * 0.3 : source.h;
  const lively = neutral ? Math.min(source.c, 0.008) : Math.min(0.1, Math.max(0.05, source.c * 0.72));

  const tones: Tones = dark
    ? {
        stage: lchToHex({ l: neutral ? 0.37 : 0.385, c: lively * 0.72, h }),
        tile: lchToHex({ l: source.l < 0.42 ? 0.335 : 0.265, c: neutral ? 0.003 : 0.022, h }),
        ink: lchToHex({ l: 0.965, c: neutral ? 0.002 : 0.012, h }),
        ink2: lchToHex({ l: 0.84, c: neutral ? 0.004 : 0.03, h }),
        veil: 'rgba(255,255,255,0.12)',
        shape: lchToHex({ l: neutral ? 0.45 : 0.47, c: lively * 0.8, h }),
      }
    : {
        stage: lchToHex({ l: neutral ? 0.885 : 0.845, c: lively, h }),
        tile: lchToHex({ l: 0.955, c: neutral ? 0.003 : 0.014, h }),
        ink: lchToHex({ l: 0.2, c: neutral ? 0.002 : 0.035, h }),
        ink2: lchToHex({ l: 0.39, c: neutral ? 0.004 : 0.05, h }),
        veil: 'rgba(255,255,255,0.42)',
        shape: lchToHex({ l: neutral ? 0.8 : 0.755, c: lively * 1.1, h }),
      };
  cache.set(key, tones);
  return tones;
}

export function readableOn(hex: string): string {
  return hexToLch(hex).l > 0.62 ? '#141414' : '#FFFFFF';
}
