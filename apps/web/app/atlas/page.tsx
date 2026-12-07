import { Suspense } from 'react';
import { AtlasExplorer } from '@/components/atlas/AtlasExplorer';
import type { IndicatorSummary } from '@/lib/api';

export const dynamic = 'force-dynamic';

async function getIndicators(): Promise<IndicatorSummary[]> {
  try {
    const base = process.env.API_URL || 'http://127.0.0.1:5000';
    const res = await fetch(`${base}/api/v1/indicators`, { next: { revalidate: 300 } });
    if (res.ok) return res.json();
  } catch {
    /* fall through */
  }
  return [
    {
      code: 'population_density',
      name: 'Population density',
      domain: 'population',
      unit: 'people/km2',
      available_periods: ['2000', '2010', '2020'],
    },
  ];
}

export default async function AtlasPage() {
  const indicators = await getIndicators();
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted">Loading Atlas…</div>}>
      <AtlasExplorer initialIndicators={indicators} />
    </Suspense>
  );
}
