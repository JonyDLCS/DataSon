'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { GitCompare, Map } from 'lucide-react';
import { cn } from '@/lib/cn';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

const NAV = [
  { href: '/atlas', label: 'Atlas', icon: Map, segment: 'atlas' as const },
  { href: '/compare', label: 'Compare', icon: GitCompare, segment: 'compare' as const },
];

function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-border bg-panel/90 px-2 py-1.5 backdrop-blur-xl md:hidden">
      {NAV.map((item) => {
        const active = pathname?.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-xs font-medium',
              active ? 'text-accent-text' : 'text-muted'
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
  const pathname = usePathname();
  const router = useRouter();
  const segment = pathname?.startsWith('/compare') ? 'compare' : 'atlas';

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="z-40 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-panel/80 px-4 backdrop-blur-xl">
        <Link href="/atlas" className="flex shrink-0 items-center gap-2 text-sm font-bold tracking-tight text-foreground">
          <Image
            src="/logo.svg"
            alt=""
            width={571}
            height={414}
            className="h-7 w-auto dark:invert"
            priority
          />
          <span className="text-xl font-bold">DataSON</span>
        </Link>
        <div className="hidden md:block">
          <SegmentedControl
            size="sm"
            value={segment}
            onChange={(id) => {
              const target = NAV.find((n) => n.segment === id);
              if (target && !pathname?.startsWith(target.href)) router.push(target.href);
            }}
            options={NAV.map((n) => ({ id: n.segment, label: n.label, icon: <n.icon className="h-3.5 w-3.5" /> }))}
          />
        </div>
        <ThemeToggle />
      </header>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden pb-14 md:pb-0">{children}</main>

      <MobileTabBar />
    </div>
  );
}
