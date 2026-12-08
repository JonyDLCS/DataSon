'use client';

import { useMemo } from 'react';
import { colorForValueScaled } from '@/lib/scales';
import type { ChoroplethSeriesResponse } from '@/lib/api';
import { useResolvedTheme } from '@/lib/useResolvedTheme';
import { cn } from '@/lib/cn';

type Props = {
  series: ChoroplethSeriesResponse;
  period: string;
  selectedCode?: string | null;
  hoverCode?: string | null;
  onHoverCode?: (code: string | null) => void;
  onSelectCode?: (code: string) => void;
};

function formatValue(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function RankingList({
  series,
  period,
  selectedCode,
  hoverCode,
  onHoverCode,
  onSelectCode,
}: Props) {
  const theme = useResolvedTheme();

  const rows = useMemo(() => {
    return series.geographies
      .map((g) => ({
        code: g.code,
        name: g.name,
        value: g.values[period]?.value ?? null,
      }))
      .filter((r): r is { code: string; name: string; value: number } => r.value != null)
      .sort((a, b) => b.value - a.value)
      .map((r, i) => ({ ...r, rank: i + 1 }));
  }, [series, period]);

  const max = rows[0]?.value ?? 0;

  return (
    <ul className="max-h-80 overflow-y-auto rounded-xl border border-border">
      {rows.map((row) => {
            const active = row.code === selectedCode || row.code === hoverCode;
            const width = max > 0 ? (row.value / max) * 100 : 0;
            return (
              <li key={row.code}>
                <button
                  type="button"
                  onMouseEnter={() => onHoverCode?.(row.code)}
                  onMouseLeave={() => onHoverCode?.(null)}
                  onClick={() => onSelectCode?.(row.code)}
                  className={cn(
                    'flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm hover:bg-elevated',
                    active && 'bg-accent/10'
                  )}
                >
                  <span className="w-6 shrink-0 text-xs text-muted-dim">{row.rank}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-foreground">{row.name}</span>
                    <span className="mt-1 block h-1 overflow-hidden rounded-full bg-elevated">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${width}%`,
                          background: colorForValueScaled(
                            row.value,
                            series.class_breaks,
                            series.indicator.palette_key,
                            theme
                          ),
                        }}
                      />
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-foreground">{formatValue(row.value)}</span>
                </button>
              </li>
          );
      })}
    </ul>
  );
}
