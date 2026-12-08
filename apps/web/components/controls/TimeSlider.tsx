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
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setPlaying(!isPlaying)}
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border transition-colors hover:border-accent/50',
          isPlaying && 'border-accent/40 text-accent-text'
        )}
        aria-label={isPlaying ? 'Pause timeline' : 'Play timeline'}
      >
        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>
      <div className="flex h-11 min-w-0 flex-1 flex-col justify-center gap-1">
        <input
          type="range"
          min={0}
          max={periods.length - 1}
          value={idx}
          onChange={(e) => onChange(periods[Number(e.target.value)])}
          aria-label="Period"
          aria-valuetext={value}
          className="period-range block w-full"
          style={{ margin: 0, ['--period' as string]: `${periods.length <= 1 ? 100 : (idx / (periods.length - 1)) * 100}%` }}
        />
        <div className="flex justify-between text-[10px] leading-none text-muted">
          <span>{periods[0]}</span>
          {value !== periods[0] && value !== periods[periods.length - 1] ? (
            <span className="font-medium text-accent-text">{value}</span>
          ) : (
            <span />
          )}
          <span>{periods[periods.length - 1]}</span>
        </div>
      </div>
    </div>
  );
}