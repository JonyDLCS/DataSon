'use client';

import { useMemo, useState } from 'react';
import { Command } from 'cmdk';
import { ChevronDown } from 'lucide-react';
import type { IndicatorSummary } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys, loadChoroplethSeries } from '@/lib/atlas-data';

type Props = {
  indicators: IndicatorSummary[];
  value: string;
  onChange: (code: string) => void;
};

export function IndicatorPicker({ indicators, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const selected = indicators.find((i) => i.code === value);
  const domains = useMemo(() => [...new Set(indicators.map((i) => i.domain))], [indicators]);

  const prefetch = (code: string) => {
    void qc.prefetchQuery({
      queryKey: queryKeys.series(code),
      queryFn: () => loadChoroplethSeries(code),
    });
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => prefetch(value)}
        className="flex w-full items-center justify-between rounded-xl border border-border bg-elevated/80 px-3 py-2.5 text-left text-sm transition-colors hover:bg-elevated"
      >
        <div className="min-w-0">
          <p className="text-xs text-muted">Indicator</p>
          <p className="truncate font-medium text-foreground">{selected?.name ?? value}</p>
          {selected ? (
            <p className="text-[10px] text-muted-dim">
              {selected.unit} · {selected.available_periods[0]}–
              {selected.available_periods[selected.available_periods.length - 1]}
            </p>
          ) : null}
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
      </button>
      {open ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-hidden rounded-xl border border-border bg-panel shadow-float">
          <Command>
            <Command.Input
              placeholder="Search indicators…"
              className="w-full border-b border-border bg-elevated px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted"
            />
            <Command.List className="max-h-56 overflow-y-auto p-1">
              <Command.Empty className="px-2 py-2 text-xs text-muted">No match.</Command.Empty>
              {domains.map((domain) => (
                <Command.Group key={domain} heading={domain} className="px-1 text-xs [&_[cmdk-group-heading]]:text-muted">
                  {indicators
                    .filter((i) => i.domain === domain)
                    .map((ind) => (
                      <Command.Item
                        key={ind.code}
                        value={`${ind.name} ${ind.code} ${ind.domain}`}
                        onMouseEnter={() => prefetch(ind.code)}
                        onSelect={() => {
                          onChange(ind.code);
                          setOpen(false);
                        }}
                        className="cursor-pointer rounded-lg px-2 py-2 text-sm text-foreground aria-selected:bg-elevated"
                      >
                        <span className="block font-medium text-foreground">{ind.name}</span>
                        <span className="text-xs text-muted">{ind.unit}</span>
                      </Command.Item>
                    ))}
                </Command.Group>
              ))}
            </Command.List>
          </Command>
        </div>
      ) : null}
    </div>
  );
}