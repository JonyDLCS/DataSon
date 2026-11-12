import { PALETTES } from '@/lib/palettes';

type Props = {
  title: string;
  unit: string;
  breaks: number[];
  paletteKey: string;
};

export function Legend({ title, unit, breaks, paletteKey }: Props) {
  const colors = PALETTES[paletteKey] ?? PALETTES.population_density;
  const pairs = breaks.slice(0, -1).map((b, i) => ({
    min: b,
    max: breaks[i + 1],
    color: colors[Math.min(i, colors.length - 1)],
  }));

  return (
    <div className="rounded-lg border border-border bg-panel/95 p-3 text-xs backdrop-blur">
      <p className="font-heading text-sm text-white">{title}</p>
      <p className="mb-2 text-[#8FA3BC]">{unit}</p>
      <ul className="space-y-1">
        {pairs.map((p) => (
          <li key={`${p.min}-${p.max}`} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm" style={{ background: p.color }} />
            <span className="font-mono">
              {p.min.toLocaleString(undefined, { maximumFractionDigits: 1 })} –{' '}
              {p.max.toLocaleString(undefined, { maximumFractionDigits: 1 })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
