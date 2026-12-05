import type { Language, MetroStation } from '../data/types';
import type { EtaSourceKind } from '../hooks/useTransitEngine';
import type { Translations } from '../i18n';
import { formatDistText, formatMmSs, toLocaleDigits } from '../utils/format';

interface NextStopBoardProps {
  nextStation: MetroStation;
  currentStation: MetroStation;
  operationalStations: MetroStation[];
  etaSeconds: number;
  effectiveHopSeconds: number;
  remainingDistanceMeters: number;
  speedKmh: number;
  etaSource: EtaSourceKind;
  destinationId: string | null;
  onSelectDestination: (id: string | null) => void;
  onSelectManualStop: (id: string) => void;
  onGotOff: () => void;
  loggedHopsCount: number;
  onResetHops: () => void;
  language: Language;
  t: Translations;
}

const TACTILE_DOT_COUNT = 16;

export function NextStopBoard({
  nextStation,
  currentStation,
  operationalStations,
  etaSeconds,
  effectiveHopSeconds,
  remainingDistanceMeters,
  speedKmh,
  etaSource,
  destinationId,
  onSelectDestination,
  onSelectManualStop,
  onGotOff,
  loggedHopsCount,
  onResetHops,
  language,
  t,
}: NextStopBoardProps) {
  const mmSsRaw = formatMmSs(etaSeconds);
  const mmSsDisplay = toLocaleDigits(mmSsRaw, language);
  const distObj = formatDistText(remainingDistanceMeters, language);
  const speedDisplay = toLocaleDigits(speedKmh, language);

  const remainingFraction = Math.max(
    0,
    Math.min(1, etaSeconds / Math.max(1, effectiveHopSeconds))
  );
  const activeDotCount = Math.max(
    1,
    Math.ceil(remainingFraction * TACTILE_DOT_COUNT)
  );

  return (
    <section
      aria-label={t.nextStopLabel}
      className="rounded-[12px] border border-[var(--border-warm)] border-l-4 border-l-[var(--kesari)] bg-white p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Marathi-first Next Stop Station Sign */}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[var(--kesari-deep)]">
            {t.nextStopLabel}
          </p>
          <h2 className="mt-0.5 text-xl font-bold leading-snug text-[#1F1712]">
            {nextStation.name.mr}
          </h2>
          {language !== 'mr' && (
            <p className="text-sm font-semibold text-[#5F5248]">
              {nextStation.name[language]}
            </p>
          )}
        </div>

        {/* 44px Tabular Countdown */}
        <div className="text-right">
          <p
            className="text-[44px] font-bold leading-none tabular-nums text-[var(--kesari-deep)]"
            aria-label={`ETA ${mmSsRaw}`}
          >
            {mmSsDisplay}
          </p>
          <span className="mt-1 inline-block rounded-[6px] border border-[var(--border-warm)] bg-[var(--bg-soft)] px-2 py-0.5 text-xs font-bold text-[#1F1712]">
            {etaSource === 'gps' ? t.etaGps : t.etaTimetable}
          </span>
        </div>
      </div>

      {/* Platform-Edge Bar of Orange Tactile Dots shrinking with ETA */}
      <div
        className="mt-3 flex items-center justify-between gap-1 rounded-[8px] border border-[var(--border-warm)] bg-[var(--bg-app)] px-2.5 py-2"
        aria-hidden="true"
      >
        {Array.from({ length: TACTILE_DOT_COUNT }).map((_, idx) => {
          const lit = idx < activeDotCount;
          return (
            <span
              key={idx}
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: lit ? '#E8731A' : '#E2D0BE',
              }}
            />
          );
        })}
      </div>

      {/* Telemetry Readouts: Distance, Speed, Hop Logger */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#1F1712]">
        <div className="flex items-center gap-3">
          <span aria-label={`Distance ${distObj.ariaLabel}`}>{distObj.display}</span>
          <span aria-label={`Speed ${speedKmh} km/h`} className="text-[#5F5248]">
            {speedDisplay} {t.speedUnit}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[#5F5248]">
            {t.hopsLogged}: <strong className="text-[#1F1712]">{toLocaleDigits(loggedHopsCount, language)}</strong>
          </span>
          {loggedHopsCount > 0 && (
            <button
              type="button"
              onClick={onResetHops}
              className="min-h-[44px] rounded-[8px] border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold text-[#1F1712]"
            >
              {t.reset}
            </button>
          )}
          <button
            type="button"
            onClick={onGotOff}
            className="min-h-[44px] rounded-[8px] border-2 border-[var(--kesari)] bg-[var(--bg-soft)] px-3 text-xs font-bold text-[var(--kesari-deep)]"
          >
            {t.iveGotOff}
          </button>
        </div>
      </div>

      {/* Destination Selector & Manual Stop Correction Picker */}
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor="peth-dest-picker"
            className="mb-1 block text-xs font-bold text-[#5F5248]"
          >
            {t.destinationLabel}
          </label>
          <select
            id="peth-dest-picker"
            value={destinationId ?? ''}
            onChange={(e) => onSelectDestination(e.target.value || null)}
            className="min-h-[44px] w-full rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] px-3 text-sm font-semibold text-[#1F1712]"
          >
            <option value="">{t.fullRideOption}</option>
            {operationalStations.slice(1).map((st) => (
              <option key={st.id} value={st.id}>
                {language === 'mr' ? st.name.mr : `${st.name.mr} — ${st.name[language]}`}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="peth-manual-picker"
            className="mb-1 block text-xs font-bold text-[#5F5248]"
          >
            {t.differentStopLabel}
          </label>
          <select
            id="peth-manual-picker"
            value={currentStation.id}
            onChange={(e) => onSelectManualStop(e.target.value)}
            className="min-h-[44px] w-full rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] px-3 text-sm font-semibold text-[#1F1712]"
          >
            {operationalStations.map((st) => (
              <option key={st.id} value={st.id}>
                {language === 'mr' ? st.name.mr : `${st.name.mr} — ${st.name[language]}`}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
