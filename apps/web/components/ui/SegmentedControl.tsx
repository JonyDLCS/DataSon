'use client';

import { cn } from '@/lib/cn';

export type SegmentOption<T extends string> = {
  id: T;
  label: string;
  icon?: React.ReactNode;
};

type Props<T extends string> = {
  options: SegmentOption<T>[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
  size?: 'sm' | 'md';
  /** When true, only icons show on very small screens if icons are provided */
  compact?: boolean;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
  size = 'md',
  compact = false,
}: Props<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex rounded-xl bg-elevated/80 p-0.5',
        size === 'sm' ? 'text-xs' : 'text-sm',
        className
      )}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-[10px] font-medium transition-colors',
              size === 'sm' ? 'px-2.5 py-1.5' : 'px-3 py-2',
              active
                ? 'bg-panel text-foreground shadow-card'
                : 'text-muted hover:text-foreground'
            )}
          >
            {opt.icon}
            <span className={cn(compact && opt.icon && 'sr-only sm:not-sr-only')}>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}