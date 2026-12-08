'use client';

import type { IndicatorSummary } from '@/lib/api';
import { SELECT_CLASS } from '@/components/ui/selectStyles';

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
    <div>
      <label className="mb-1 block text-xs text-muted">Height (3D)</label>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        className={SELECT_CLASS}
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