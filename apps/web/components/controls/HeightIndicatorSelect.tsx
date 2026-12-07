'use client';

import type { IndicatorSummary } from '@/lib/api';

type Props = {
  indicators: IndicatorSummary[];
  colorIndicator: string;
  value: string | null;
  onChange: (code: string | null) => void;
};

export function HeightIndicatorSelect({
  indicators,
  colorIndicator,
  value,
  onChange,
}: Props) {
  return (
    <div className="rounded-lg border border-border bg-panel/95 p-3 backdrop-blur">
      <label className="mb-1 block text-xs text-muted">Height (3D)</label>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        className="w-full rounded-md border border-border bg-elevated px-2 py-2 text-sm text-white"
      >
        <option value="">Same as color</option>
        {indicators
          .filter((i) => i.code !== colorIndicator)
          .map((i) => (
            <option key={i.code} value={i.code}>
              {i.name} ({i.unit})
            </option>
          ))}
      </select>
    </div>
  );
}