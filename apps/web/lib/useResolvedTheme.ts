'use client';

import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import type { ThemeMode } from '@/lib/theme-colors';

/** Resolved light/dark after hydration (avoids SSR mismatch). */
export function useResolvedTheme(): ThemeMode {
  const { resolvedTheme } = useTheme();
  const [mode, setMode] = useState<ThemeMode>('light');

  useEffect(() => {
    setMode(resolvedTheme === 'dark' ? 'dark' : 'light');
  }, [resolvedTheme]);

  return mode;
}