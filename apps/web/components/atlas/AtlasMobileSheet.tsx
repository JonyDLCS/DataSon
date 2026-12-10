'use client';

import { Drawer } from 'vaul';
import { useEffect, useState, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AtlasMobileSheet({ children, open, onOpenChange }: Props) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mobile = window.matchMedia('(width < 1024px)');
    const update = () => setIsMobile(mobile.matches);
    update();
    mobile.addEventListener('change', update);
    return () => mobile.removeEventListener('change', update);
  }, []);

  if (!isMobile) return null;

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/50 lg:hidden" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col rounded-t-xl border border-border bg-panel pb-safe lg:hidden">
          <div className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-elevated" />
          <div className="overflow-y-auto p-4">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
