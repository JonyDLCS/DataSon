import { paletteForClasses } from '@/lib/scales';

type Props = {
  title: string;
  unit: string;
  breaks: number[];
  paletteKey: string;
};

function formatBreak(n: number): string {
  const abs = Math.abs(n);
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : abs >= 1 ? 2 : abs >= 0.01 ? 3 : 5;
  return n.toLocaleString(undefined, { maximumFractionDigits: digits });
}

export function Legend({ title, unit, breaks, paletteKey }: Props) {
  const classCount = Math.max(1, breaks.length - 1);
  const colors = paletteForClasses(paletteKey, classCount);
  const pairs = breaks.slice(0, -1).map((b, i) => ({
    min: b,
    max: breaks[i + 1],
    color: colors[Math.min(i, colors.length - 1)],
  }));

  return (
    <div className="rounded-lg border border-border bg-panel/95 p-3 text-xs backdrop-blur">
      <p className="font-heading text-sm text-white">{title}</p>
      <p className="mb-2 text-muted">{unit}</p>
      <ul className="space-y-1">
        {pairs.map((p) => (
          <li key={`${p.min}-${p.max}`} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm" style={{ background: p.color }} />
            <span className="font-mono">
              {formatBreak(p.min)} – {formatBreak(p.max)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}