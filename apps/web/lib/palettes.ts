import {
  DIVERGING_DARK,
  DIVERGING_LIGHT,
  SEQUENTIAL_DARK,
  SEQUENTIAL_LIGHT,
  type ThemeMode,
  noDataFill,
} from '@/lib/theme-colors';

const THEME_PALETTES: Record<string, { light: string[]; dark: string[] }> = {
  population_density: { light: SEQUENTIAL_LIGHT, dark: SEQUENTIAL_DARK },
  economic: { light: SEQUENTIAL_LIGHT, dark: SEQUENTIAL_DARK },
  agriculture: { light: SEQUENTIAL_LIGHT, dark: SEQUENTIAL_DARK },
  water: { light: SEQUENTIAL_LIGHT, dark: SEQUENTIAL_DARK },
  drought: { light: SEQUENTIAL_LIGHT, dark: SEQUENTIAL_DARK },
  change_diverging: { light: DIVERGING_LIGHT, dark: DIVERGING_DARK },
};

/** @deprecated use paletteStops — kept for type compatibility */
export const PALETTES: Record<string, string[]> = {
  population_density: SEQUENTIAL_LIGHT,
  change_diverging: DIVERGING_LIGHT,
};

export function paletteStops(paletteKey: string, theme: ThemeMode): string[] {
  const entry = THEME_PALETTES[paletteKey] ?? THEME_PALETTES.population_density;
  return theme === 'dark' ? entry.dark : entry.light;
}

/** Index of the class bin for value given monotonic class breaks (length >= 2). */
export function binIndex(value: number, breaks: number[]): number {
  if (breaks.length < 2) return 0;
  for (let i = breaks.length - 2; i >= 0; i--) {
    if (value >= breaks[i]) return i;
  }
  return 0;
}

export function colorForValue(
  value: number | null | undefined,
  breaks: number[],
  paletteKey: string,
  theme: ThemeMode = 'light'
): string {
  const colors = paletteStops(paletteKey, theme);
  if (value == null || breaks.length < 2) return noDataFill(theme);
  const idx = binIndex(value, breaks);
  return colors[Math.min(idx, colors.length - 1)];
}