'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { GitCompare, Map } from 'lucide-react';

const NAV = [
  { href: '/atlas', label: 'Atlas', icon: Map },
  { href: '/compare', label: 'Compare', icon: GitCompare },
];

function NavLink({
  item,
  className,
  showLabel = true,
}: {
  item: (typeof NAV)[number];
  className?: string;
  showLabel?: boolean;
}) {
  const pathname = usePathname();
  const active = pathname?.startsWith(item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors',
        active ? 'bg-elevated text-cyan' : 'text-muted hover:bg-elevated hover:text-white',
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {showLabel ? <span>{item.label}</span> : <span className="sr-only">{item.label}</span>}
    </Link>
  );
}

function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-border bg-panel/95 px-2 py-1 backdrop-blur md:hidden">
      {NAV.map((item) => {
        const active = pathname?.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex flex-col items-center gap-0.5 rounded-md px-2 py-1 text-[10px]',
              active ? 'text-cyan' : 'text-muted'
            )}
          >
            <Icon className="h-5 w-5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-obsidian text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-panel px-4 py-6 lg:flex">
        <div className="mb-8">
          <p className="font-heading text-xs uppercase tracking-[0.2em] text-cyan/80">Sonora Atlas</p>
          <h1 className="font-heading text-lg font-semibold">Geospatial intelligence</h1>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>
      </aside>

      {/* Tablet icon rail */}
      <aside className="hidden w-14 shrink-0 flex-col items-center gap-1 border-r border-border bg-panel py-4 md:flex lg:hidden">
        {NAV.map((item) => (
          <NavLink key={item.href} item={item} showLabel={false} className="px-2" />
        ))}
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden pb-14 md:pb-0">
        {children}
      </main>

      <MobileTabBar />
    </div>
  );
}