import { AppShell } from '@/components/layout/AppShell';
import { fetchJson } from '@/lib/api';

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

export default async function IndicatorDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  let detail: IndicatorDetail | null = null;
  try {
    detail = await fetchJson(`/indicators/${code}`);
  } catch {
    detail = null;
  }

  return (
    <AppShell>
      <div className="p-8 max-w-3xl">
        <p className="text-xs uppercase tracking-wider text-cyan">{detail?.domain ?? '—'}</p>
        <h2 className="font-heading text-3xl font-semibold">{detail?.name ?? code}</h2>
        <p className="mt-4 font-mono text-2xl text-white">
          Latest periods: {detail?.available_periods?.join(', ') ?? '—'}
        </p>
        <p className="mt-6 text-sm text-[#A8B5C7]">{detail?.description}</p>
        <h3 className="mt-8 font-heading text-sm text-white">Methodology</h3>
        <p className="mt-2 text-sm text-[#8FA3BC]">{detail?.methodology ?? 'See data catalog.'}</p>
      </div>
    </AppShell>
  );
}
