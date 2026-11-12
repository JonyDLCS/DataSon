import { AppShell } from '@/components/layout/AppShell';
import { DataSourceBadge } from '@/components/panels/DataSourceBadge';
import { fetchJson } from '@/lib/api';

export const dynamic = 'force-dynamic';

type IndicatorDetail = {
  code: string;
  name: string;
  domain: string;
  unit: string;
  description?: string;
  methodology?: string;
  available_periods: string[];
  provenance?: Record<string, unknown>;
};

type RankingRow = { code: string; name: string; value: number; status: string };

export default async function IndicatorDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const latestPeriod = '2020';
  let detail: IndicatorDetail | null = null;
  let rankings: RankingRow[] = [];
  let distribution: Record<string, unknown> = {};

  try {
    detail = await fetchJson(`/indicators/${code}`);
    if (!detail) throw new Error('missing');
    const period = detail.available_periods.at(-1) ?? latestPeriod;
    const [rankRes, distRes] = await Promise.all([
      fetchJson<{ rankings: RankingRow[] }>(
        `/rankings?indicator=${code}&period=${period}&limit=10`
      ),
      fetchJson<{ distribution: Record<string, unknown> }>(
        `/distribution?indicator=${code}&period=${period}`
      ),
    ]);
    rankings = rankRes.rankings;
    distribution = distRes.distribution;
  } catch {
    detail = null;
  }

  return (
    <AppShell>
      <div className="max-w-3xl p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-cyan">{detail?.domain ?? '—'}</p>
            <h2 className="font-heading text-3xl font-semibold">{detail?.name ?? code}</h2>
          </div>
          <DataSourceBadge provenance={detail?.provenance ?? null} />
        </div>
        <p className="mt-4 font-mono text-lg text-white">
          Periods: {detail?.available_periods?.join(', ') ?? '—'}
          {detail?.unit ? (
            <span className="ml-2 text-sm text-[#8FA3BC]">Unit: {detail.unit}</span>
          ) : null}
        </p>
        <p className="mt-6 text-sm text-[#A8B5C7]">{detail?.description}</p>

        <h3 className="mt-8 font-heading text-sm text-white">Top municipalities</h3>
        <ul className="mt-2 divide-y divide-border rounded-lg border border-border bg-panel">
          {rankings.map((r, i) => (
            <li key={r.code} className="flex justify-between px-4 py-2 text-sm">
              <span>
                <span className="mr-2 font-mono text-amber">{i + 1}</span>
                {r.name}
              </span>
              <span className="font-mono text-cyan">
                {r.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}{' '}
                {detail?.unit}
              </span>
            </li>
          ))}
          {!rankings.length ? (
            <li className="px-4 py-3 text-sm text-[#6B7D96]">No rankings — load population data.</li>
          ) : null}
        </ul>

        <h3 className="mt-8 font-heading text-sm text-white">Distribution</h3>
        <dl className="mt-2 grid grid-cols-2 gap-3 text-sm">
          {distribution.count != null ? (
            <>
              <dt className="text-[#8FA3BC]">Count</dt>
              <dd className="font-mono">{String(distribution.count)}</dd>
              <dt className="text-[#8FA3BC]">Min</dt>
              <dd className="font-mono">{String(distribution.min)}</dd>
              <dt className="text-[#8FA3BC]">Median</dt>
              <dd className="font-mono">{String(distribution.median)}</dd>
              <dt className="text-[#8FA3BC]">Max</dt>
              <dd className="font-mono">{String(distribution.max)}</dd>
            </>
          ) : (
            <dd className="text-[#6B7D96]">No distribution data.</dd>
          )}
        </dl>

        <h3 className="mt-8 font-heading text-sm text-white">Methodology</h3>
        <p className="mt-2 text-sm text-[#8FA3BC]">{detail?.methodology ?? 'See data catalog.'}</p>
      </div>
    </AppShell>
  );
}
