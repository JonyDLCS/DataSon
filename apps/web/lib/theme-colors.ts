/** Data-series and map colours from the user palette (hex, theme-independent). */
export const PALETTE = {
  periwinkle: '#A682FF',
  slateBlue: '#715AFF',
  cornflower: '#5887FF',
  maya: '#55C1FF',
  deepSpace: '#102E4A',
} as const;

export const COMPARE_A = PALETTE.slateBlue;
export const COMPARE_B = PALETTE.maya;

export const WARNING_HEX = '#FF9F0A';

/** Sequential ramp: light theme low → high by lightness. */
export const SEQUENTIAL_LIGHT = ['#E8F4FF', PALETTE.maya, PALETTE.cornflower, PALETTE.slateBlue, PALETTE.deepSpace];

/** Dark theme: high values brightest; darkest stop lifted for basemap visibility. */
export const SEQUENTIAL_DARK = [PALETTE.deepSpace, '#1A3A5C', PALETTE.cornflower, PALETTE.maya, '#B8E8FF'];

export const DIVERGING_LIGHT = [WARNING_HEX, '#F5F5F7', PALETTE.maya];
export const DIVERGING_DARK = [WARNING_HEX, '#3A3A3C', PALETTE.maya];

export type ThemeMode = 'light' | 'dark';

export function noDataFill(theme: ThemeMode): string {
  return theme === 'dark' ? '#3A3A3C' : '#E5E5EA';
}

export function mapSelectionStroke(): string {
  return PALETTE.slateBlue;
}

export function mapHoverStroke(theme: ThemeMode): string {
  return theme === 'dark' ? '#F5F5F7' : '#1D1D1F';
}