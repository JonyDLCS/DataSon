function resolveApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (typeof window === 'undefined') {
    const base = process.env.API_URL || 'http://127.0.0.1:5000';
    return `${base}/api/v1${normalized}`;
  }
  return `/api/v1${normalized}`;
}

export class ApiRequestError extends Error {
  constructor(path: string, readonly status: number) {
    super(`API ${path} failed: ${status}`);
  }
}

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const isServer = typeof window === 'undefined';
  const res = await fetch(resolveApiUrl(path), {
    ...init,
    headers: { Accept: 'application/json', ...init?.headers },
    ...(isServer ? { next: { revalidate: 60 } } : {}),
  });
  if (!res.ok) {
    throw new ApiRequestError(path, res.status);
  }
  return res.json() as Promise<T>;
}

export type ChoroplethSeriesResponse = {
  indicator: {
    code: string;
    name: string;
    unit: string;
    palette_key: string;
  };
  periods: string[];
  class_breaks: number[];
  geographies: Array<{
    code: string;
    name: string;
    values: Record<
      string,
      { value: number | null; status: string; rank: number | null }
    >;
  }>;
  metadata: { provenance: Record<string, unknown> | null; status?: string };
};

export type ChoroplethResponse = {
  indicator: {
    code: string;
    name: string;
    unit: string;
    palette_key: string;
  };
  period: string;
  class_breaks: number[];
  geographies: Array<{
    code: string;
    name: string;
    value: number | null;
    status: string;
    rank: number | null;
  }>;
  metadata: { provenance: Record<string, unknown> | null; status?: string };
};

export type IndicatorSummary = {
  code: string;
  name: string;
  domain: string;
  unit: string;
  available_periods: string[];
};

export type MunicipalityRef = { code: string; name: string };
