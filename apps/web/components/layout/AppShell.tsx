'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

const NAV = [
  { href: '/atlas', label: 'Atlas' },
  { href: '/indicators', label: 'Indicators' },
  { href: '/compare', label: 'Compare' },
  { href: '/layers', label: 'Data Layers' },
  { href: '/stories', label: 'Stories' },
  { href: '/catalog', label: 'Data Catalog' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-obsidian text-[#E8EDF4]">
      <aside className="flex w-56 shrink-0 flex-col border-r border-border bg-panel px-4 py-6">
        <div className="mb-8">
          <p className="font-heading text-xs uppercase tracking-[0.2em] text-cyan/80">Sonora Atlas</p>
          <h1 className="font-heading text-lg font-semibold">Geospatial intelligence</h1>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'rounded-md px-3 py-2 text-sm transition-colors',
                pathname?.startsWith(item.href)
                  ? 'bg-elevated text-cyan'
                  : 'text-[#A8B5C7] hover:bg-elevated hover:text-white'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 overflow-hidden">{children}</main>
    </div>
  );
}
