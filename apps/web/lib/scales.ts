import { binIndex, paletteStops } from '@/lib/palettes';
import { noDataFill, type ThemeMode } from '@/lib/theme-colors';

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function interpolatePalette(stops: string[], n: number): string[] {
  if (n <= 1) return [stops[0] ?? '#E5E5EA'];
  if (stops.length >= n) return stops.slice(0, n);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const pos = t * (stops.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(stops.length - 1, lo + 1);
    const frac = pos - lo;
    const [r1, g1, b1] = parseHex(stops[lo]);
    const [r2, g2, b2] = parseHex(stops[hi]);
    out.push(toHex(lerp(r1, r2, frac), lerp(g1, g2, frac), lerp(b1, b2, frac)));
  }
  return out;
}

export function paletteForClasses(
  paletteKey: string,
  classCount: number,
  theme: ThemeMode = 'light'
): string[] {
  const base = paletteStops(paletteKey, theme);
  const n = Math.max(1, classCount);
  return interpolatePalette(base, n);
}

export function divergingBreaks(values: number[], nClasses: number): number[] {
  if (!values.length) return Array.from({ length: nClasses + 1 }, (_, i) => i);
  const neg = values.filter((v) => v < 0).sort((a, b) => a - b);
  const pos = values.filter((v) => v >= 0).sort((a, b) => a - b);
  if (!neg.length || !pos.length) {
    const sorted = [...values].sort((a, b) => a - b);
    const breaks = [sorted[0]];
    for (let i = 1; i < nClasses; i++) {
      const idx = Math.floor((i * sorted.length) / nClasses);
      breaks.push(sorted[Math.min(sorted.length - 1, idx)]);
    }
    if (breaks[breaks.length - 1] !== sorted[sorted.length - 1]) {
      breaks.push(sorted[sorted.length - 1]);
    }
    return breaks;
  }
  const mid = 0;
  const leftCount = Math.floor(nClasses / 2);
  const rightCount = nClasses - leftCount;
  const left: number[] = [neg[0]];
  for (let i = 1; i < leftCount; i++) {
    const idx = Math.floor((i * neg.length) / leftCount);
    left.push(neg[Math.min(neg.length - 1, idx)]);
  }
  const right: number[] = [];
  for (let i = 1; i <= rightCount; i++) {
    const idx = Math.floor((i * pos.length) / rightCount);
    right.push(pos[Math.min(pos.length - 1, idx - 1)]);
  }
  const merged = [...left, mid, ...right].filter((v, i, arr) => i === 0 || v > arr[i - 1]);
  if (merged[merged.length - 1] !== pos[pos.length - 1]) merged.push(pos[pos.length - 1]);
  return merged;
}

export function colorForValueScaled(
  value: number | null | undefined,
  breaks: number[],
  paletteKey: string,
  theme: ThemeMode = 'light'
): string {
  if (value == null || breaks.length < 2) return noDataFill(theme);
  const classCount = breaks.length - 1;
  const colors = paletteForClasses(paletteKey, classCount, theme);
  const idx = binIndex(value, breaks);
  return colors[Math.min(idx, colors.length - 1)];
}

export function rgbaForValue(
  value: number | null | undefined,
  breaks: number[],
  paletteKey: string,
  alpha = 200,
  theme: ThemeMode = 'light'
): [number, number, number, number] {
  const hex = colorForValueScaled(value, breaks, paletteKey, theme);
  const [r, g, b] = parseHex(hex);
  return [r, g, b, alpha];
}

export { binIndex };

export const HEIGHT_TRANSITION_MS = 600;

export function heightScale(
  value: number | null | undefined,
  maxValue: number,
  ceilingMeters = 45000
): number {
  if (value == null || maxValue <= 0) return 0;
  return (value / maxValue) * ceilingMeters;
}

export function histogramBins(values: number[], binCount = 12): Array<{ min: number; max: number; count: number }> {
  if (!values.length) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return [{ min, max, count: values.length }];
  const width = (max - min) / binCount;
  const bins = Array.from({ length: binCount }, (_, i) => ({
    min: min + i * width,
    max: min + (i + 1) * width,
    count: 0,
  }));
  for (const v of values) {
    const idx = Math.min(binCount - 1, Math.floor((v - min) / width));
    bins[idx].count += 1;
  }
  return bins;
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
