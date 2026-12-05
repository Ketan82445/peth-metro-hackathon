import type {
  AskResponsePayload,
  CommuterMode,
  GroundingSource,
  Language,
  LiveNarrateResult,
  NearbyResponsePayload,
  SegmentPack,
  ServerCapabilities,
} from '../data/types';

const TIMEOUT_MS = 5000;

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onAbort, { once: true });
  }
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onAbort);
  }
}

export interface HealthResponse {
  ok: boolean;
  service: string;
  timestamp: string;
  stub?: boolean;
}

export async function getHealth(): Promise<HealthResponse | null> {
  try {
    const res = await fetchWithTimeout('/api/health', { method: 'GET' });
    if (!res.ok) return null;
    return (await res.json()) as HealthResponse;
  } catch {
    return null;
  }
}

export async function getCapabilities(): Promise<ServerCapabilities | null> {
  try {
    const res = await fetchWithTimeout('/api/capabilities', { method: 'GET' });
    if (!res.ok) return null;
    return (await res.json()) as ServerCapabilities;
  } catch {
    return null;
  }
}

export interface NarrateApiRequest {
  segmentId: string;
  fromStation: string;
  toStation: string;
  passThroughLandmarks: string[];
  direction: string;
  language: Language;
  etaSeconds: number;
  lat: number | null;
  lng: number | null;
  commuterMode: CommuterMode;
  recentFactIds: string[];
  factPack: SegmentPack | undefined;
  observedWps?: number;
}

export async function postNarrate(
  body: NarrateApiRequest,
  signal?: AbortSignal
): Promise<LiveNarrateResult | null> {
  try {
    const res = await fetchWithTimeout(
      '/api/narrate',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      signal
    );
    if (!res.ok) return null;
    return (await res.json()) as LiveNarrateResult;
  } catch {
    return null;
  }
}

export interface TtsApiResult {
  blobUrl: string;
  modelUsed: string | null;
  latencyMs: number | null;
}

export async function postTts(
  text: string,
  language: Language,
  voiceName?: string
): Promise<TtsApiResult | null> {
  try {
    const res = await fetchWithTimeout('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language, voiceName }),
    });
    if (!res.ok) return null;
    const modelUsed = res.headers.get('X-TTS-Model');
    const latencyRaw = res.headers.get('X-Latency-Ms');
    const latencyMs =
      latencyRaw && Number.isFinite(Number(latencyRaw)) ? Number(latencyRaw) : null;
    const wavBlob = await res.blob();
    return {
      blobUrl: URL.createObjectURL(wavBlob),
      modelUsed,
      latencyMs,
    };
  } catch {
    return null;
  }
}

/**
 * Exact field contract matching server/index.ts POST /api/ask
 */
export interface AskApiRequest {
  question: string;
  language: Language;
  receiptsMode: boolean;
  imageBase64?: string;
  imageMimeType?: string;
  lat: number | null;
  lng: number | null;
  context?: {
    lineName?: string;
    fromStation?: string;
    toStation?: string;
    passThroughLandmarks?: string[];
    direction?: string;
    elevated?: boolean;
  };
}

export async function postAsk(
  body: AskApiRequest,
  signal?: AbortSignal
): Promise<{
  ok: boolean;
  error?: string;
  grounded?: {
    answer: string;
    groundingSources: GroundingSource[];
    confidence: string;
    latencyMs: number;
  };
  ungrounded?: {
    answer: string;
    latencyMs: number;
  };
}> {
  try {
    const res = await fetchWithTimeout(
      '/api/ask',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      signal
    );
    const data = (await res.json()) as AskResponsePayload & { error?: string };
    if (!res.ok || !data.ok || !data.grounded) {
      return { ok: false, error: data.error || 'Unavailable' };
    }
    return {
      ok: true,
      grounded: {
        answer: data.grounded.answer,
        groundingSources: data.grounded.sources ?? [],
        confidence: data.grounded.confidence,
        latencyMs: data.grounded.latencyMs,
      },
      ungrounded: data.ungrounded
        ? {
            answer: data.ungrounded.answer,
            latencyMs: data.ungrounded.latencyMs,
          }
        : undefined,
    };
  } catch {
    return { ok: false, error: 'Offline or timed out' };
  }
}

export interface NearbyApiRequest {
  stationId: string;
  stationName: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  category: string;
  language: Language;
  customQuery?: string;
  commuterMode?: CommuterMode;
}

export async function postNearby(
  body: NearbyApiRequest,
  signal?: AbortSignal
): Promise<NearbyResponsePayload | null> {
  try {
    const res = await fetchWithTimeout(
      '/api/nearby',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      signal
    );
    if (!res.ok) return null;
    return (await res.json()) as NearbyResponsePayload;
  } catch {
    return null;
  }
}
