'use client';

import { useMemo, useRef, useState } from 'react';
import { Command } from 'cmdk';
import { Search } from 'lucide-react';

type Muni = { code: string; name: string };

type Props = {
  municipalities: Muni[];
  onSelect: (code: string) => void;
  onCompare?: (code: string) => void;
};

/** "Álamos" should match when the user types "alamos". */
function withoutAccents(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function MunicipalitySearch({ municipalities, onSelect, onCompare }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const sorted = useMemo(
    () => [...municipalities].sort((a, b) => a.name.localeCompare(b.name)),
    [municipalities]
  );

  const close = () => {
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  return (
    <Command
      label="Search municipalities"
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="flex items-center gap-2 rounded-lg border border-border bg-panel/95 px-3 backdrop-blur focus-within:border-cyan/50">
        <Search className="h-4 w-4 shrink-0 text-muted" />
        <Command.Input
          ref={inputRef}
          value={query}
          onValueChange={(value) => {
            setQuery(value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          placeholder="Search municipalities…"
          className="w-full bg-transparent py-2 text-sm text-white outline-none placeholder:text-muted"
        />
      </div>
      {open ? (
        <Command.List
          // Keep focus in the text box so clicking an option does not close the list first.
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-border bg-panel p-1 shadow-xl"
        >
          <Command.Empty className="px-2 py-3 text-xs text-muted">No results.</Command.Empty>
          {sorted.map((m) => (
            <Command.Item
              key={m.code}
              value={`${m.name} ${m.code}`}
              keywords={[withoutAccents(m.name)]}
              onSelect={() => {
                onSelect(m.code);
                close();
              }}
              className="flex cursor-pointer items-center justify-between rounded px-2 py-1.5 text-sm aria-selected:bg-elevated"
            >
              <span>{m.name}</span>
              <span className="flex gap-2 font-mono text-[10px] text-muted-dim">
                {m.code}
                {onCompare ? (
                  <span
                    role="link"
                    className="cursor-pointer text-cyan hover:underline"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCompare(m.code);
                    }}
                  >
                    Compare
                  </span>
                ) : null}
              </span>
            </Command.Item>
          ))}
        </Command.List>
      ) : null}
    </Command>
  );
}
