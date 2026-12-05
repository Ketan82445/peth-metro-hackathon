import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { LINE_MAP } from '../data';
import type { Language, LineId, MetroLine, MetroStation } from '../data/types';
import type { Translations } from '../i18n';
import { formatMmSs, toLocaleDigits } from '../utils/format';

interface StationViewProps {
  activeLine: MetroLine;
  station: MetroStation;
  destinationStation: MetroStation | null;
  operationalStations: MetroStation[];
  onSelectStation: (id: string) => void;
  onSelectLine: (id: LineId) => void;
  onBoarded: () => void;
  onOpenExitMode: () => void;
  language: Language;
  t: Translations;
}

export function StationView({
  activeLine,
  station,
  destinationStation,
  operationalStations,
  onSelectStation,
  onSelectLine,
  onBoarded,
  onOpenExitMode,
  language,
  t,
}: StationViewProps) {
  const [countdownSec, setCountdownSec] = useState<number>(() => {
    const nowSec = Math.floor(Date.now() / 1000);
    return 480 - (nowSec % 480);
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownSec((s) => (s <= 1 ? 480 : s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const mmSsRaw = formatMmSs(countdownSec);
  const mmSsDisplay = toLocaleDigits(mmSsRaw, language);

  const showDistrictCourtDiagram =
    station.id === 'district-court' || destinationStation?.id === 'district-court';

  return (
    <section aria-label={t.modeStation} className="space-y-3.5">
      <div className="rounded-[12px] border border-[var(--border-warm)] border-l-4 border-l-[var(--kesari)] bg-white p-4">
        {/* Line Badge (dot with white/dark casing + line name) */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex items-center gap-2">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#1F1712]/40 ring-2 ring-white"
              style={{ backgroundColor: activeLine.color }}
              aria-hidden="true"
            />
            <span className="text-xs font-bold text-[#1F1712]">
              {activeLine.name[language]}
            </span>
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

        {/* Marathi-first Station Sheet Title (Yatra One >= 28px) */}
        <h2 className="font-wordmark mt-3 text-[28px] leading-[1.2] text-[#1F1712] sm:text-[32px]">
          {station.name.mr}
        </h2>
        {language !== 'mr' && (
          <p className="mt-0.5 text-base font-bold text-[#5F5248]">
            {station.name[language]}
          </p>
        )}

        {/* Next Train Countdown (Timetable estimate) + Exits */}
        <div className="mt-4 grid gap-3">
          <div className="rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#5F5248]">{t.nextTrainIn}</span>
              <span className="rounded-[6px] border border-[var(--border-warm)] bg-white px-2 py-0.5 text-xs font-bold text-[#1F1712]">
                {t.timetableEstimate}
              </span>
            </div>
            <p
              className="mt-1.5 text-[40px] font-bold leading-none tabular-nums text-[var(--kesari-deep)]"
              aria-label={`Next train in ${mmSsRaw}`}
            >
              {mmSsDisplay}
            </p>
          </div>

          <div className="rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] p-3.5">
            <p className="mb-1.5 text-xs font-bold text-[#5F5248]">{t.exitsLabel}</p>
            <ul className="space-y-1 text-xs font-semibold text-[#1F1712]">
              {station.exits.map((ex) => (
                <li key={ex}>— {ex}</li>
              ))}
            </ul>
          </div>
        </div>

        <button
          type="button"
          onClick={onBoarded}
          className="mt-4 flex min-h-[48px] w-full items-center justify-center rounded-[10px] bg-[var(--kesari-deep)] px-4 text-base font-bold text-white"
        >
          {t.iveBoarded}
        </button>

        {/* Simple one-tap preview card to inspect What's Around This Station */}
        <button
          type="button"
          onClick={onOpenExitMode}
          className="mt-2.5 flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-soft)] px-3.5 py-2 text-left"
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--kesari-deep)]">{t.whatsAroundStation}</p>
            <p className="truncate text-xs font-semibold text-[#1F1712]">
              {station.nearbyLandmark[language]}
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[var(--kesari-deep)]" aria-hidden="true" />
        </button>
      </div>

      {/* Simple Flat 3-Line Interchange Diagram at District Court (Pink, Aqua, Purple) */}
      {showDistrictCourtDiagram && (
        <div className="rounded-[12px] border border-[var(--border-warm)] bg-white p-4">
          <h3 className="text-sm font-bold text-[#1F1712]">{t.interchangeHubTitle}</h3>

          {/* Minimal flat horizontal 3-track schematic crossing central interchange hub */}
          <div
            className="relative my-3 rounded-[8px] border border-[var(--border-warm)] bg-[var(--bg-app)] px-3 py-3"
            aria-hidden="true"
          >
            <div className="relative space-y-2.5">
              {(['pink', 'aqua', 'purple'] as const).map((id) => (
                <div key={id} className="flex h-[8px] w-full items-center rounded-full border border-[#1F1712]/25 bg-white px-0.5">
                  <div
                    className="h-[4px] w-full rounded-full"
                    style={{ backgroundColor: LINE_MAP[id].color }}
                  />
                </div>
              ))}
              <div className="absolute inset-y-[-6px] left-1/2 w-[10px] -translate-x-1/2 rounded-[4px] border-2 border-[#1F1712] bg-[var(--kesari)]" />
            </div>
          </div>

          <div className="space-y-2">
            {(['pink', 'aqua', 'purple'] as const).map((id) => {
              const l = LINE_MAP[id];
              const isCurrent = l.id === activeLine.id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectLine(id)}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded-[10px] border px-3 text-left text-xs font-bold ${
                    isCurrent
                      ? 'border-2 border-[var(--kesari)] bg-[var(--bg-soft)] text-[#1F1712]'
                      : 'border-[var(--border-warm)] bg-white text-[#1F1712]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-[#1F1712]/40 ring-2 ring-white"
                      style={{ backgroundColor: l.color }}
                      aria-hidden="true"
                    />
                    <span>{l.name[language]}</span>
                  </span>
                  <span className="text-[#5F5248]">
                    {id === 'purple' ? '-33m' : 'Elevated'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
