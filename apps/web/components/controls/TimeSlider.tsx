'use client';

type Props = {
  periods: string[];
  value: string;
  onChange: (period: string) => void;
};

export function TimeSlider({ periods, value, onChange }: Props) {
  if (!periods.length) return null;
  const idx = Math.max(0, periods.indexOf(value));

  return (
    <div className="rounded-lg border border-border bg-panel/95 p-3 backdrop-blur">
      <div className="mb-2 flex justify-between text-xs text-[#8FA3BC]">
        <span>Period</span>
        <span className="font-mono text-cyan">{value}</span>
      </div>
      <input
        type="range"
        min={0}
        max={periods.length - 1}
        value={idx}
        onChange={(e) => onChange(periods[Number(e.target.value)])}
        className="w-full accent-cyan"
      />
      <div className="mt-1 flex justify-between font-mono text-[10px] text-[#6B7D96]">
        <span>{periods[0]}</span>
        <span>{periods[periods.length - 1]}</span>
      </div>
    </div>
  );
}
