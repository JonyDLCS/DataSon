'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { fetchJson } from '@/lib/api';

export default function ComparePage() {
  const [geoA, setGeoA] = useState('26030');
  const [geoB, setGeoB] = useState('26018');
  const [data, setData] = useState<{ comparisons: unknown[] } | null>(null);

  useEffect(() => {
    const indicators = 'population_total,population_density,population_growth_rate';
    fetchJson<{ comparisons: unknown[] }>(
      `/compare?geographies=${geoA},${geoB}&indicators=${indicators}&period=2020`
    )
      .then(setData)
      .catch(() => setData(null));
  }, [geoA, geoB]);

  return (
    <AppShell>
      <div className="p-8">
        <h2 className="font-heading text-2xl font-semibold">Compare</h2>
        <div className="mt-4 flex gap-3">
          <input
            value={geoA}
            onChange={(e) => setGeoA(e.target.value)}
            className="rounded border border-border bg-elevated px-2 py-1 font-mono text-sm"
            placeholder="CVEGEO A"
          />
          <input
            value={geoB}
            onChange={(e) => setGeoB(e.target.value)}
            className="rounded border border-border bg-elevated px-2 py-1 font-mono text-sm"
            placeholder="CVEGEO B"
          />
        </div>
        <pre className="mt-6 overflow-auto rounded-lg border border-border bg-panel p-4 text-xs">
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    </AppShell>
  );
}
