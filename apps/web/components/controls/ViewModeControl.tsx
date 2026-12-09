'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { AtlasViewMode } from '@/lib/useAtlasParams';

const MODES: { id: AtlasViewMode; label: string }[] = [
  { id: 'flat', label: 'Flat' },
  { id: 'extruded', label: '3D' },
  { id: 'columns', label: 'Columns' },
];

type Props = {
  value: AtlasViewMode;
  onChange: (mode: AtlasViewMode) => void;
};

export function ViewModeControl({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const current = MODES.find((mode) => mode.id === value) ?? MODES[1];

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative w-fit">
      <button
        type="button"
        onClick={() => setOpen((next) => !next)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={cn(
          'inline-flex items-center gap-2 rounded-xl border border-border bg-panel/85 px-3 py-2 text-sm',
          'shadow-float backdrop-blur-xl transition-colors hover:bg-elevated',
          open && 'border-accent/40'
        )}
      >
        <span className="font-medium">{current.label}</span>
        <ChevronDown className="h-4 w-4 text-muted" />
      </button>
      {open ? (
        <div
          role="listbox"
          aria-label="Map view"
          className="absolute left-0 top-full z-50 mt-2 w-40 rounded-panel border border-border bg-panel p-1 shadow-float backdrop-blur-xl"
        >
          {MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              role="option"
              aria-selected={mode.id === value}
              onClick={() => {
                onChange(mode.id);
                setOpen(false);
              }}
              className={cn(
                'flex w-full rounded-lg px-3 py-2 text-left text-sm',
                mode.id === value ? 'bg-accent/15 font-medium text-accent-text' : 'text-foreground hover:bg-elevated'
              )}
            >
              {mode.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
