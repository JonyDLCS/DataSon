import { ExternalLink } from 'lucide-react';

type Props = {
  provenance: Record<string, unknown> | null | undefined;
};

export function DataSourceBadge({ provenance }: Props) {
  if (!provenance) {
    return (
      <div className="rounded-xl border border-dashed border-border px-2 py-1 text-xs text-muted-dim">
        Source metadata unavailable
      </div>
    );
  }
  const dataset = String(provenance.dataset_name ?? provenance.dataset ?? 'INEGI');
  const url = provenance.source_url as string | undefined;
  const quality = provenance.data_quality as string | undefined;
  const qualityLabel = quality === 'demo_estimate' ? 'Demo estimate' : quality === 'mixed' ? 'Mixed sources' : null;

  return (
    <div className="ml-auto flex w-fit max-w-full flex-col items-end gap-1">
      {qualityLabel ? (
        <span
          className={
            quality === 'demo_estimate'
              ? 'rounded-lg border border-warning/40 bg-warning/10 px-2 py-0.5 text-xs text-warning'
              : 'rounded-lg border border-accent/30 bg-accent/10 px-2 py-0.5 text-xs text-accent-text'
          }
        >
          {qualityLabel}
        </span>
      ) : null}
      <a
        href={url ?? '#'}
        target="_blank"
        rel="noreferrer"
        className="inline-flex w-fit max-w-full min-w-0 items-center gap-1.5 rounded-xl border border-border bg-panel/90 px-2 py-1 text-xs text-accent-text backdrop-blur hover:border-accent/50"
      >
        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
        <span className="min-w-0 truncate">Source: {dataset}</span>
      </a>
    </div>
  );
}
