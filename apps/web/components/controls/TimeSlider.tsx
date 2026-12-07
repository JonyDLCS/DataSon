'use client';

import { Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

type Props = {
  periods: string[];
  value: string;
  onChange: (period: string) => void;
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
};

export function TimeSlider({ periods, value, onChange, playing, onPlayingChange }: Props) {
  const [internalPlay, setInternalPlay] = useState(false);
  const isPlaying = playing ?? internalPlay;
  const setPlaying = onPlayingChange ?? setInternalPlay;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const idx = Math.max(0, periods.indexOf(value));

  const tick = useCallback(() => {
    const i = periods.indexOf(value);
    const next = periods[(i + 1) % periods.length];
    onChange(next);
  }, [periods, value, onChange]);

  useEffect(() => {
    if (!isPlaying || periods.length < 2) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(tick, 1400);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, periods.length, tick]);

  if (!periods.length) return null;

  return (
    <div className="rounded-lg border border-border bg-panel/95 p-3 backdrop-blur">
      <div className="mb-2 flex justify-between text-xs text-muted">
        <span>Period</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying(!isPlaying)}
            className={cn(
              'rounded border border-border p-1 hover:border-cyan/50',
              isPlaying && 'border-cyan/40 text-cyan'
            )}
            aria-label={isPlaying ? 'Pause timeline' : 'Play timeline'}
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
          <span className="font-mono text-cyan">{value}</span>
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={periods.length - 1}
        value={idx}
        onChange={(e) => onChange(periods[Number(e.target.value)])}
        className="w-full accent-cyan"
      />
      <div className="mt-1 flex justify-between font-mono text-[10px] text-muted-dim">
        <span>{periods[0]}</span>
        <span>{periods[periods.length - 1]}</span>
      </div>
    </div>
  );
}