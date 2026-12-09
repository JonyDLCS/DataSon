'use client';

import { useMemo } from 'react';
import { COMPARE_A, COMPARE_B, PALETTE } from '@/lib/theme-colors';
import { useResolvedTheme } from '@/lib/useResolvedTheme';

export type ChartTheme = {
  axis: string;
  grid: string;
  legend: string;
  seriesPrimary: string;
  seriesSecondary: string;
  seriesMuted: string;
  highlight: string;
  median: string;
};

export function chartThemeFor(mode: 'light' | 'dark'): ChartTheme {
  if (mode === 'dark') {
    return {
      axis: '#98989D',
      grid: '#38383A',
      legend: '#98989D',
      seriesPrimary: PALETTE.slateBlue,
      seriesSecondary: PALETTE.maya,
      seriesMuted: PALETTE.cornflower,
      highlight: PALETTE.periwinkle,
      median: '#FF9F0A',
    };
  }
  return {
    axis: '#6E6E73',
    grid: '#E5E5EA',
    legend: '#6E6E73',
    seriesPrimary: PALETTE.slateBlue,
    seriesSecondary: PALETTE.maya,
    seriesMuted: PALETTE.cornflower,
    highlight: PALETTE.slateBlue,
    median: '#FF9F0A',
  };
}

export function useChartTheme(): ChartTheme {
  const mode = useResolvedTheme();
  return useMemo(() => chartThemeFor(mode), [mode]);
}

export { COMPARE_A, COMPARE_B };