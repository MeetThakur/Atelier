import { useEffect, useReducer } from 'react';
import { cachedSwatch, hslToHex, loadSwatch, toHsl } from '../lib/colors';
import type { CanvasPieceData } from '../components/studio/canvasTypes';

const NEUTRAL = { light: '#F3F1EA', dark: '#1E1E1C' };

export function useMatchedBackdrop(pieces: CanvasPieceData[], isDark: boolean, enabled: boolean): string {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const uriKey = enabled ? Array.from(new Set(pieces.map((p) => p.item.image))).join('\n') : '';

  useEffect(() => {
    if (!uriKey) return;
    let cancelled = false;
    const missing = uriKey.split('\n').filter((uri) => cachedSwatch(uri) === undefined);
    if (missing.length === 0) return;
    void Promise.all(missing.map(loadSwatch)).then(() => {
      if (!cancelled) refresh();
    });
    return () => {
      cancelled = true;
    };
  }, [uriKey]);

  const fallback = isDark ? NEUTRAL.dark : NEUTRAL.light;
  if (!enabled) return fallback;

  let hero: { h: number; s: number } | null = null;
  let best = 0;
  for (const piece of pieces) {
    const swatch = cachedSwatch(piece.item.image);
    if (!swatch) continue;
    const hsl = toHsl(swatch);
    const score = piece.scale * piece.scale * (0.15 + swatch.saturation) + piece.zIndex * 0.001;
    if (score > best) {
      best = score;
      hero = { h: hsl.h, s: swatch.saturation };
    }
  }

  if (!hero || hero.s < 0.12) return fallback;
  return isDark
    ? hslToHex(hero.h, Math.min(0.42, hero.s * 0.6), 0.17)
    : hslToHex(hero.h, Math.min(0.85, Math.max(0.45, hero.s)), 0.9);
}
