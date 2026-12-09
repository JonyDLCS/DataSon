'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

const CYCLE = ['system', 'light', 'dark'] as const;

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <span
        className={cn(
          'inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-panel/80',
          className
        )}
        aria-hidden
      />
    );
  }

  const current = (theme ?? 'system') as (typeof CYCLE)[number];
  const idx = CYCLE.indexOf(current);
  const next = CYCLE[(idx + 1) % CYCLE.length];
  const Icon = current === 'dark' ? Moon : current === 'light' ? Sun : Monitor;

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-panel/80',
        'text-muted backdrop-blur transition-colors hover:bg-elevated hover:text-foreground',
        className
      )}
      aria-label={`Theme: ${current}. Switch to ${next}.`}
      title={`Theme: ${current}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}