type Row = { name: string; value: number | null; unit?: string };

export function MetricComparison({ rows }: { rows: Row[] }) {
  const max = Math.max(...rows.map((r) => r.value ?? 0), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="flex justify-between text-xs">
            <span>{r.name}</span>
            <span className="font-mono text-cyan">
              {r.value?.toLocaleString() ?? '—'} {r.unit}
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded bg-elevated">
            <div
              className="h-full rounded bg-electric"
              style={{ width: `${((r.value ?? 0) / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
