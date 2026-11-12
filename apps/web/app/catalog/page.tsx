import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { fetchJson } from '@/lib/api';

export const dynamic = 'force-dynamic';

type DatasetRow = { code: string; name: string; domain: string; source_url?: string };

export default async function CatalogPage() {
  let datasets: DatasetRow[] = [];
  try {
    datasets = await fetchJson('/datasets');
  } catch {
    datasets = [];
  }

  return (
    <AppShell>
      <div className="p-8">
        <h2 className="font-heading text-2xl font-semibold">Data Catalog</h2>
        <ul className="mt-6 space-y-2">
          {datasets.map((d) => (
            <li key={d.code}>
              <Link href={`/catalog/${d.code}`} className="text-cyan hover:underline">
                {d.name}
              </Link>
              <span className="ml-2 text-xs text-[#6B7D96]">{d.domain}</span>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
