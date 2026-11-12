import { AppShell } from '@/components/layout/AppShell';
import { fetchJson } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function DatasetPage({
  params,
}: {
  params: Promise<{ dataset: string }>;
}) {
  const { dataset } = await params;
  let detail: Record<string, unknown> | null = null;
  try {
    detail = await fetchJson(`/datasets/${dataset}`);
  } catch {
    detail = null;
  }

  return (
    <AppShell>
      <div className="p-8 max-w-3xl">
        <h2 className="font-heading text-2xl font-semibold">
          {(detail?.name as string) ?? dataset}
        </h2>
        <p className="mt-4 text-sm text-[#A8B5C7]">{detail?.description as string}</p>
        <pre className="mt-6 overflow-auto rounded-lg border border-border bg-panel p-4 text-xs">
          {JSON.stringify(detail, null, 2)}
        </pre>
      </div>
    </AppShell>
  );
}
