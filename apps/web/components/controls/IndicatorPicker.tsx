'use client';

import type { IndicatorSummary } from '@/lib/api';

type Props = {
  indicators: IndicatorSummary[];
  value: string;
  onChange: (code: string) => void;
};

export function IndicatorPicker({ indicators, value, onChange }: Props) {
  const domains = [...new Set(indicators.map((i) => i.domain))];

  return (
    <div className="rounded-lg border border-border bg-panel/95 p-3 backdrop-blur">
      <label className="mb-1 block text-xs text-[#8FA3BC]">Indicator</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-border bg-elevated px-2 py-2 text-sm text-white"
      >
        {domains.map((domain) => (
          <optgroup key={domain} label={domain}>
            {indicators
              .filter((i) => i.domain === domain)
              .map((i) => (
                <option key={i.code} value={i.code}>
                  {i.name}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
