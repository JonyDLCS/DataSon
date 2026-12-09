'use client';

import { motion, useReducedMotion } from 'framer-motion';

function Bone({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`rounded-xl bg-elevated ${className ?? ''}`}
      animate={reduce ? undefined : { opacity: [0.5, 0.85, 0.5] }}
      transition={{ duration: 1.4, repeat: Infinity }}
    />
  );
}

export function MapSkeleton() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-background p-6">
      <Bone className="h-8 w-48" />
      <Bone className="h-4 w-64" />
      <p className="text-xs text-muted">Loading map…</p>
    </div>
  );
}

export function PanelSkeleton() {
  return (
    <div className="space-y-3">
      <Bone className="h-4 w-32" />
      <Bone className="h-10 w-full" />
      <Bone className="h-40 w-full" />
    </div>
  );
}