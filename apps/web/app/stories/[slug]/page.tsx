import { AppShell } from '@/components/layout/AppShell';
import { StoryBlock } from '@/components/stories/StoryBlock';

const CONTENT: Record<string, { title: string; blocks: { title: string; body: string }[] }> = {
  'hermosillo-growth': {
    title: 'The Growth of Hermosillo',
    blocks: [
      {
        title: 'Population momentum',
        body: 'Hermosillo (CVEGEO 26030) leads statewide population counts in each census period available in SONORA ATLAS.',
      },
      {
        title: 'Urban footprint',
        body: 'Pair choropleth density layers with GHSL built-up rasters (planned ingestion) to compare people vs. paved area.',
      },
    ],
  },
  'agricultural-powerhouse': {
    title: 'The Agricultural Powerhouse',
    blocks: [
      {
        title: 'Cajeme & the Yaqui Valley',
        body: 'Municipal SIAP production ranks highlight wheat and vegetables concentrated in the south.',
      },
    ],
  },
  'water-under-pressure': {
    title: 'Water Under Pressure',
    blocks: [
      {
        title: 'Separate indicators',
        body: 'Reservoir storage, drought severity, and groundwater availability remain distinct measures — never combined into a single “water score”.',
      },
    ],
  },
};

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = CONTENT[slug];
  if (!story) {
    return (
      <AppShell>
        <div className="p-8">Story not found.</div>
      </AppShell>
    );
  }
  return (
    <AppShell>
      <article className="mx-auto max-w-2xl p-8">
        <h1 className="font-heading text-3xl font-semibold">{story.title}</h1>
        {story.blocks.map((b) => (
          <StoryBlock key={b.title} title={b.title} body={b.body} indicatorCode="population_density" />
        ))}
      </article>
    </AppShell>
  );
}
