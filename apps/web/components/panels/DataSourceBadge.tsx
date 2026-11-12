type Props = {
  provenance: Record<string, unknown> | null | undefined;
};

export function DataSourceBadge({ provenance }: Props) {
  if (!provenance) {
    return (
      <div className="rounded-md border border-dashed border-border px-2 py-1 text-[10px] text-[#6B7D96]">
        Source metadata unavailable
      </div>
    );
  }
  const dataset = String(provenance.dataset_name ?? provenance.dataset ?? 'INEGI');
  const url = provenance.source_url as string | undefined;
  const quality = provenance.data_quality as string | undefined;
  const qualityLabel =
    quality === 'demo_estimate'
      ? 'Demo estimate'
      : quality === 'inegi'
        ? 'INEGI'
        : quality === 'mixed'
          ? 'Mixed sources'
          : null;

  return (
    <div className="flex flex-col items-end gap-1">
      {qualityLabel ? (
        <span
          className={
            quality === 'demo_estimate'
              ? 'rounded border border-amber/40 bg-amber/10 px-2 py-0.5 text-[10px] text-amber'
              : 'rounded border border-cyan/30 bg-cyan/10 px-2 py-0.5 text-[10px] text-cyan'
          }
        >
          {qualityLabel}
        </span>
      ) : null}
      <a
        href={url ?? '#'}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 rounded-md border border-border bg-elevated px-2 py-1 text-[10px] text-cyan hover:border-cyan/50"
      >
        Source: {dataset}
      </a>
    </div>
  );
}
