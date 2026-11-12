export const PALETTES: Record<string, string[]> = {
  population_density: ['#8FE9FF', '#39BDEB', '#2495C7', '#1B6F9E', '#0D3D5C'],
  economic: ['#6B8AFF', '#4779FF', '#6B4FDD', '#4A2FA8'],
  agriculture: ['#FFF3C4', '#E7AC53', '#7CB342', '#2E7D32'],
  water: ['#B3E5FC', '#4FC3F7', '#0288D1', '#01579B'],
  drought: ['#FFF59D', '#FFB74D', '#F4511E', '#B71C1C'],
  change_diverging: ['#E57373', '#E0E0E0', '#40D6AD'],
};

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
  paletteKey: string
): string {
  const colors = PALETTES[paletteKey] ?? PALETTES.population_density;
  if (value == null || breaks.length < 2) return '#26374B';
  const idx = binIndex(value, breaks);
  return colors[Math.min(idx, colors.length - 1)];
}
