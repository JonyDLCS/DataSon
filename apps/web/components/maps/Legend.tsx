'use client';

import { paletteForClasses } from '@/lib/scales';
import { useResolvedTheme } from '@/lib/useResolvedTheme';

type Props = {
  title: string;
  unit: string;
  breaks: number[];
  paletteKey: string;
  compact?: boolean;
};

function formatBreak(n: number): string {
  const abs = Math.abs(n);
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : abs >= 1 ? 2 : abs >= 0.01 ? 3 : 5;
  return n.toLocaleString(undefined, { maximumFractionDigits: digits });
}

export function Legend({ title, unit, breaks, paletteKey, compact = false }: Props) {
  const theme = useResolvedTheme();
  const classCount = Math.max(1, breaks.length - 1);
  const colors = paletteForClasses(paletteKey, classCount, theme);
  const min = breaks[0];
  const max = breaks[breaks.length - 1];

  if (compact) {
    const gradient = `linear-gradient(to right, ${colors.join(', ')})`;
    return (
      <div className="w-fit rounded-panel border border-border bg-panel/85 px-3 py-1.5 shadow-float backdrop-blur-xl">
        <div className="h-2 w-28 rounded-full" style={{ background: gradient }} />
        <div className="mt-0.5 flex w-28 justify-between text-[10px] text-muted">
          <span>{formatBreak(min)}</span>
          <span>{unit}</span>
          <span>{formatBreak(max)}</span>
        </div>
      </div>
    );
  }

  const pairs = breaks.slice(0, -1).map((b, i) => ({
    min: b,
    max: breaks[i + 1],
    color: colors[Math.min(i, colors.length - 1)],
  }));

  return (
    <div className="rounded-panel border border-border bg-panel/85 p-3 text-xs shadow-float backdrop-blur-xl">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mb-2 text-muted">{unit}</p>
      <ul className="space-y-1">
        {pairs.map((p) => (
          <li key={`${p.min}-${p.max}`} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm" style={{ background: p.color }} />
            <span>
              {formatBreak(p.min)} – {formatBreak(p.max)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}