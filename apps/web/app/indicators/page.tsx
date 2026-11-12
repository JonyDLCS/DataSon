import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { fetchJson, type IndicatorSummary } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function IndicatorsPage() {
  let indicators: IndicatorSummary[] = [];
  try {
    indicators = await fetchJson('/indicators');
  } catch {
    indicators = [];
  }

  return (
    <AppShell>
      <div className="p-8">
        <h2 className="font-heading text-2xl font-semibold">Indicators</h2>
        <p className="mt-1 text-sm text-[#8FA3BC]">Statistical explorer across domains</p>
        <ul className="mt-6 divide-y divide-border rounded-lg border border-border bg-panel">
          {indicators.map((ind) => (
            <li key={ind.code}>
              <Link
                href={`/indicators/${ind.code}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-elevated"
              >
                <div>
                  <p className="font-medium">{ind.name}</p>
                  <p className="text-xs text-[#8FA3BC]">{ind.domain}</p>
                </div>
                <span className="font-mono text-xs text-cyan">{ind.unit}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
