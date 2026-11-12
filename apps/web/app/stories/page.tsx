import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';

const STORIES = [
  {
    slug: 'hermosillo-growth',
    title: 'The Growth of Hermosillo',
    summary: 'Urban expansion, population, and land use over three decades',
  },
  {
    slug: 'agricultural-powerhouse',
    title: 'The Agricultural Powerhouse',
    summary: 'Where Sonora’s crop production concentrates',
  },
  {
    slug: 'water-under-pressure',
    title: 'Water Under Pressure',
    summary: 'Reservoirs, drought, and rainfall across the state',
  },
];

export default function StoriesPage() {
  return (
    <AppShell>
      <div className="p-8">
        <h2 className="font-heading text-2xl font-semibold">Stories</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {STORIES.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/stories/${s.slug}`}
                className="block rounded-lg border border-border bg-panel p-4 hover:border-cyan/40"
              >
                <h3 className="font-heading text-lg">{s.title}</h3>
                <p className="mt-2 text-sm text-[#8FA3BC]">{s.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
