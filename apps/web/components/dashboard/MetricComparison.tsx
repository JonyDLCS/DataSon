type Entry = { name: string; value: number | null; color: string };

type Props = {
  title: string;
  unit: string;
  period: string;
  entries: Entry[];
  className?: string;
};

function format(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function summary(entries: Entry[], unit: string, period: string): string {
  const [a, b] = entries;
  if (!a || !b || a.value == null || b.value == null) return `No data for ${period}`;
  if (a.value === b.value) return 'Same value';
  const higher = a.value > b.value ? a : b;
  const gap = Math.abs(a.value - b.value);
  // A gap between two percentages is in points, not percent.
  return `${higher.name} is higher by ${format(gap)} ${unit === 'percent' ? 'points' : unit}`;
}

export function MetricComparison({ title, unit, period, entries, className }: Props) {
  const maxAbs = Math.max(...entries.map((e) => Math.abs(e.value ?? 0)), 0);
  // With negative values (e.g. shrinking population) bars grow from a centre line.
  const diverging = entries.some((e) => (e.value ?? 0) < 0);

  return (
    <section
      className={`flex flex-col rounded-xl border border-border bg-panel p-4 md:p-5 ${className ?? ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-base font-semibold text-white">{title}</h3>
          <p className="text-xs text-muted">{unit}</p>
        </div>
        <span className="shrink-0 rounded-md bg-elevated px-2 py-0.5 font-mono text-xs text-muted">
          {period}
        </span>
      </div>

      <ul className="mt-4 flex-1 space-y-4">
        {entries.map((entry, i) => {
          const share = maxAbs > 0 ? Math.abs(entry.value ?? 0) / maxAbs : 0;
          const width = diverging ? share * 50 : share * 100;
          const left = diverging ? ((entry.value ?? 0) < 0 ? 50 - width : 50) : 0;
          return (
            <li key={`${entry.name}-${i}`}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2 text-sm text-foreground">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: entry.color }}
                  />
                  <span className="truncate">{entry.name}</span>
                </span>
                <span className="shrink-0 font-mono text-lg text-white">
                  {entry.value != null ? format(entry.value) : '—'}
                </span>
              </div>
              <div className="relative mt-1.5 h-1.5 rounded-full bg-elevated">
                <div
                  className="absolute inset-y-0 rounded-full"
                  style={{ left: `${left}%`, width: `${width}%`, background: entry.color }}
                />
                {diverging ? (
                  <div className="absolute inset-y-[-2px] left-1/2 w-px bg-muted-dim" />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 border-t border-border pt-3 text-xs text-muted">
        {summary(entries, unit, period)}
      </p>
    </section>
  );
}
