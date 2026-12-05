import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, Footprints, Play } from 'lucide-react';
import { PACK_MAP, SEGMENTS } from '../data';
import type {
  CommuterMode,
  Language,
  MetroStation,
  NearbyCategory,
  NearbyPlace,
  NearbyResponsePayload,
} from '../data/types';
import type { Translations } from '../i18n';
import { postNearby } from '../lib/api';
import { toLocaleDigits } from '../utils/format';
import { PaithaniBorder } from './PuneriMotifs';

interface ExitViewProps {
  station: MetroStation;
  operationalStations: MetroStation[];
  onSelectStation: (id: string) => void;
  language: Language;
  commuterMode: CommuterMode;
  t: Translations;
  onPlayText: (text: string) => void;
  audioFirst: boolean;
}

const RADII = [
  { meters: 200, label: '200 m' },
  { meters: 500, label: '500 m' },
  { meters: 1000, label: '1 km' },
  { meters: 2000, label: '2 km' },
];

const CATEGORIES: NearbyCategory[] = [
  'Food',
  'ATM',
  'Hospital',
  'Bus/Auto',
  'Heritage',
  'Parks',
  'Shopping',
];

function isMaanStation(id: string): boolean {
  return id.startsWith('pink-maan');
}

function buildWalkUrl(name: string, placeId?: string): string {
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', `${name}, Pune`);
  if (placeId) url.searchParams.set('destination_place_id', placeId);
  url.searchParams.set('travelmode', 'walking');
  return url.toString();
}

export function ExitView({
  station,
  operationalStations,
  onSelectStation,
  language,
  commuterMode,
  t,
  onPlayText,
  audioFirst,
}: ExitViewProps) {
  const [radiusMeters, setRadiusMeters] = useState<number>(() =>
    isMaanStation(station.id) ? 1000 : 500
  );
  const [category, setCategory] = useState<NearbyCategory>('Food');
  const [customQuery, setCustomQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [era, setEra] = useState<'then' | 'now'>('then');
  const [loading, setLoading] = useState(false);
  const [payload, setPayload] = useState<NearbyResponsePayload | null>(null);

  useEffect(() => {
    setRadiusMeters(isMaanStation(station.id) ? 1000 : 500);
  }, [station.id]);

  const neighborhoodFact = useMemo(() => {
    const seg = SEGMENTS.find(
      (s) => s.toStationId === station.id || s.fromStationId === station.id
    );
    const pack = seg ? PACK_MAP[seg.packId] : undefined;
    return pack?.facts?.[0] ?? null;
  }, [station.id]);

  const offlineFallback = useMemo<NearbyResponsePayload>(() => {
    const landmark = station.nearbyLandmark[language];
    const places: NearbyPlace[] = [
      {
        name: landmark,
        category: t.categories.Heritage,
        distanceText: radiusMeters >= 1000 ? '450 m' : '300 m',
        walkMinutes: 4,
        openStatus: t.cachedStationGuide,
        whyRelevant: station.exits[0] ?? landmark,
        mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${landmark}, Pune`
        )}`,
      },
      ...station.exits.slice(0, 2).map((ex, i) => ({
        name: `${station.name[language]} — ${ex}`,
        category: t.categories['Bus/Auto'],
        distanceText: i === 0 ? '50 m' : '90 m',
        walkMinutes: 1,
        openStatus: t.cachedStationGuide,
        whyRelevant: ex,
        mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${station.name.en} Metro Station Pune`
        )}`,
      })),
    ];

    return {
      ok: true,
      summary: `${station.name[language]}: ${landmark}. ${station.exits[0] ?? ''}`,
      places,
      groundingSources: [],
      offlineFallback: true,
    };
  }, [station, language, radiusMeters, t]);

  // Debounced 400ms POST /api/nearby call
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      const res = await postNearby(
        {
          stationId: station.id,
          stationName: station.name[language],
          lat: station.lat,
          lng: station.lng,
          radiusMeters,
          category,
          language,
          customQuery: submittedQuery || undefined,
          commuterMode,
        },
        controller.signal
      );
      if (controller.signal.aborted) return;
      setLoading(false);
      if (!res || !res.ok || !res.places?.length) {
        setPayload(offlineFallback);
        return;
      }
      setPayload(res);
      if (audioFirst && res.summary) {
        onPlayText(res.summary);
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    station.id,
    station.name,
    station.lat,
    station.lng,
    radiusMeters,
    category,
    language,
    submittedQuery,
    commuterMode,
    offlineFallback,
    audioFirst,
    onPlayText,
  ]);

  const handleQuerySubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(customQuery.trim());
  };

  const activeData = payload ?? offlineFallback;

  return (
    <section aria-label={t.modeExit} className="space-y-3.5">
      <div className="rounded-[12px] border border-[var(--border-warm)] bg-white p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold text-[var(--kesari-deep)]">{t.aroundPrefix}</p>
            <h2 className="font-wordmark text-[28px] leading-[1.2] text-[#1F1712]">
              {station.name.mr}
            </h2>
            {language !== 'mr' && (
              <p className="text-sm font-bold text-[#5F5248]">{station.name[language]}</p>
            )}
          </div>

          <select
            aria-label={t.differentStopLabel}
            value={station.id}
            onChange={(e) => onSelectStation(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] px-3 text-xs font-bold text-[#1F1712] sm:w-auto"
          >
            {operationalStations.map((st) => (
              <option key={st.id} value={st.id}>
                {language === 'mr' ? st.name.mr : `${st.name.mr} — ${st.name[language]}`}
              </option>
            ))}
          </select>
        </div>

        {/* Then / Now Neighborhood Heritage Card */}
        {neighborhoodFact && (
          <div className="mt-3">
            <div className="mb-2 inline-flex rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-soft)] p-0.5">
              {(
                [
                  { id: 'then', label: t.thenLabel },
                  { id: 'now', label: t.nowLabel },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={era === tab.id}
                  onClick={() => setEra(tab.id)}
                  className={`min-h-[44px] rounded-[8px] px-3 text-xs font-bold ${
                    era === tab.id
                      ? 'bg-[var(--kesari-deep)] text-white'
                      : 'text-[#1F1712]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {era === 'then' ? (
              <div className="overflow-hidden rounded-[10px] border border-[var(--border-warm)] border-l-4 border-l-[var(--kesari)] bg-[#FFF8EB] text-[#1F1712]">
                <PaithaniBorder />
                <p className="font-then p-3.5 text-base font-medium leading-[1.65]">
                  {neighborhoodFact.thenText[language]}
                </p>
              </div>
            ) : (
              <div className="rounded-[10px] border border-[var(--border-warm)] border-l-4 border-l-[#123A3D] bg-[var(--bg-app)] p-3.5 text-[#1F1712]">
                <p className="text-base font-medium leading-[1.65]">
                  {neighborhoodFact.nowText[language]}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Radius, Category & Custom Query */}
      <div className="space-y-3 rounded-[12px] border border-[var(--border-warm)] bg-white p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-bold text-[#5F5248]">{t.radiusLabel}:</span>
          {RADII.map((r) => (
            <button
              key={r.meters}
              type="button"
              aria-pressed={radiusMeters === r.meters}
              onClick={() => setRadiusMeters(r.meters)}
              className={`min-h-[44px] rounded-[10px] px-3 text-xs font-bold ${
                radiusMeters === r.meters
                  ? 'bg-[var(--kesari-deep)] text-white'
                  : 'border border-[var(--border-warm)] bg-[var(--bg-app)] text-[#1F1712]'
              }`}
            >
              {toLocaleDigits(r.label, language)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
              className={`min-h-[44px] rounded-[10px] border px-3 text-xs font-bold ${
                category === cat
                  ? 'border-[var(--kesari-deep)] bg-[var(--kesari-deep)] text-white'
                  : 'border-[var(--border-warm)] bg-[var(--bg-soft)] text-[#1F1712]'
              }`}
            >
              {t.categories[cat]}
            </button>
          ))}
        </div>

        <form onSubmit={handleQuerySubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={customQuery}
            onChange={(e) => setCustomQuery(e.target.value)}
            placeholder={t.exitQueryPlaceholder}
            aria-label={t.exitQueryPlaceholder}
            className="min-h-[44px] min-w-0 flex-1 rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] px-3 text-sm font-medium text-[#1F1712] placeholder:text-[#786A60]"
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] shrink-0 rounded-[10px] bg-[var(--kesari-deep)] px-4 text-xs font-bold text-white"
          >
            {t.findButton}
          </button>
        </form>
      </div>

      {/* Spoken Orientation Summary */}
      <div className="rounded-[12px] border border-[var(--border-warm)] border-l-4 border-l-[#123A3D] bg-[var(--bg-soft)] p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#123A3D]">
            {activeData.offlineFallback ? t.cachedStationGuide : t.withSearchMaps}
          </span>
          <button
            type="button"
            onClick={() => onPlayText(activeData.summary)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[var(--kesari-deep)] px-3 text-xs font-bold text-white"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.playAnswer}</span>
          </button>
        </div>
        <p aria-live="polite" className="text-base font-medium leading-[1.6] text-[#1F1712]">
          {activeData.summary}
        </p>
      </div>

      {/* Flat 1px-Divided Place Rows */}
      <div className="divide-y divide-[var(--border-warm)] rounded-[12px] border border-[var(--border-warm)] bg-white">
        {activeData.places.map((place, idx) => (
          <div
            key={`${place.name}-${idx}`}
            className="flex flex-col justify-between gap-3 p-3.5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: /open|उघडे|खुला/i.test(place.openStatus)
                      ? '#123A3D'
                      : '#E8731A',
                  }}
                  aria-hidden="true"
                />
                <h3 className="text-sm font-bold text-[#1F1712]">{place.name}</h3>
                <span className="rounded-[6px] border border-[var(--border-warm)] bg-[var(--bg-app)] px-2 py-0.5 text-[11px] font-bold text-[#5F5248]">
                  {place.openStatus}
                </span>
              </div>
              <p className="mt-1 flex items-center gap-2.5 text-xs font-bold text-[var(--kesari-deep)]">
                <span>{toLocaleDigits(place.distanceText, language)}</span>
                <span className="text-[#5F5248]">
                  {toLocaleDigits(place.walkMinutes, language)} min
                </span>
              </p>
              <p className="mt-1 text-xs text-[#1F1712]">{place.whyRelevant}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <a
                href={place.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ticket-chip inline-flex min-h-[44px] items-center gap-1 border border-[var(--border-warm)] bg-[var(--bg-soft)] px-3.5 text-xs font-bold text-[#1F1712]"
              >
                <span>{t.sourcesLabel}</span>
                <ExternalLink className="h-3 w-3 text-[var(--kesari-deep)]" aria-hidden="true" />
              </a>

              <a
                href={buildWalkUrl(place.name, place.placeId)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[var(--kesari-deep)] px-4 text-xs font-bold text-white"
              >
                <Footprints className="h-4 w-4" aria-hidden="true" />
                <span>{t.walkButton}</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
