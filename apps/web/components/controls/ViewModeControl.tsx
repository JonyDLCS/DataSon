'use client';

import type { AtlasViewMode } from '@/lib/useAtlasParams';
import { cn } from '@/lib/cn';

const MODES: { id: AtlasViewMode; label: string }[] = [
  { id: 'flat', label: 'Flat' },
  { id: 'extruded', label: '3D' },
  { id: 'columns', label: 'Columns' },
  { id: 'terrain', label: 'Terrain' },
];

type Props = {
  value: AtlasViewMode;
  onChange: (mode: AtlasViewMode) => void;
};

export function ViewModeControl({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-panel/95 p-1 backdrop-blur">
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onChange(m.id)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs transition-colors',
            value === m.id ? 'bg-cyan/20 text-cyan' : 'text-muted hover:bg-elevated hover:text-white'
          )}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}