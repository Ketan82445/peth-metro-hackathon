import { ArrowLeftRight } from 'lucide-react';
import { LINES } from '../data';
import type { Direction, Language, LineId, MetroLine, MetroSegment, MetroStation } from '../data/types';
import type { Translations } from '../i18n';
import { JaripatkaPennant } from './PuneriMotifs';

interface RouteStripProps {
  activeLine: MetroLine;
  lineId: LineId;
  onSelectLine: (id: LineId) => void;
  direction: Direction;
  onToggleDirection: () => void;
  orderedStations: MetroStation[];
  segments: MetroSegment[];
  segmentIndex: number;
  segmentProgress: number;
  nextStationId: string;
  onInspectStation?: (stationId: string) => void;
  language: Language;
  t: Translations;
}

export function RouteStrip({
  activeLine,
  lineId,
  onSelectLine,
  direction,
  onToggleDirection,
  orderedStations,
  segments,
  segmentIndex,
  segmentProgress,
  nextStationId,
  onInspectStation,
  language,
  t,
}: RouteStripProps) {
  const activeSeg = segments[segmentIndex];
  const fromOrderIdx = activeSeg
    ? orderedStations.findIndex((s) => s.id === activeSeg.fromStationId)
    : 0;
  const toOrderIdx = activeSeg
    ? orderedStations.findIndex((s) => s.id === activeSeg.toStationId)
    : 1;

  // Continuous index position along ALL orderedStations (including closed_passthrough)
  const currentStationFloat =
    fromOrderIdx >= 0 && toOrderIdx > fromOrderIdx
      ? fromOrderIdx + (toOrderIdx - fromOrderIdx) * segmentProgress
      : Math.max(0, fromOrderIdx);

  // Spacing: ~5 stops visible inside ~350px mobile strip -> 78px per station slot
  const spacingPx = 78;
  // Fixed train marker sits at left: 35% of the viewport box; shift inner track in pixels relative to 35% anchor
  const trackShiftPx = -(currentStationFloat * spacingPx);
  const trackTotalWidth = Math.max(300, (orderedStations.length - 1) * spacingPx);

  return (
    <section
      aria-label="Metro Route Strip"
      className="rounded-[10px] border border-[var(--border-warm)] bg-white p-3"
    >
      {/* Horizontal sliding line diagram with fixed bhagwa train marker at 35% */}
      <div className="relative h-[144px] w-full overflow-hidden rounded-[8px] border border-[var(--border-warm)] bg-[#FFF9F2]">
        {/* Sliding stations & cased track anchored at 35% of the parent container */}
        <div
          className="absolute top-0 h-full transition-transform duration-200 ease-linear"
          style={{
            left: '35%',
            width: `${trackTotalWidth}px`,
            transform: `translateX(${trackShiftPx}px)`,
          }}
        >
          {/* High-contrast 12px dark rail casing + white inner edge + 6px line-colour track ending cleanly at terminals */}
          <div
            className="absolute left-0 right-0 top-1/2 flex h-[12px] -translate-y-1/2 items-center bg-[#2A211C] px-0.5"
            aria-hidden="true"
          >
            <div className="flex h-[8px] w-full items-center bg-white">
              <div className="h-[6px] w-full" style={{ backgroundColor: activeLine.color }} />
            </div>
          </div>

          {orderedStations.map((st, idx) => {
            const x = idx * spacingPx;
            const isTop = idx % 2 === 0;
            const isPassthrough = st.status === 'closed_passthrough';
            const isNext = st.id === nextStationId;
            const isInterchange = st.interchangeLines.length > 0;

            return (
              <div
                key={`${st.id}-${idx}`}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${x}px` }}
              >
                {/* Next stop fluttering bhagwa pennant directly above dot, below staggered label */}
                {isNext && (
                  <JaripatkaPennant className="pointer-events-none absolute top-0 left-1/2 h-4 w-4 -translate-x-1/2" />
                )}

                {/* Station Dot Button: open = filled with dark & white casing; passthrough = hollow dashed */}
                <button
                  type="button"
                  onClick={() => onInspectStation?.(st.id)}
                  aria-label={`${st.name[language]}${isPassthrough ? ` (${t.passingNoStop})` : ''}`}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
                >
                  {isPassthrough ? (
                    <span
                      className="h-4 w-4 rounded-full border-2 border-dashed border-[#1F1712] bg-white"
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className={`inline-flex items-center justify-center rounded-full bg-white p-[1.5px] ring-1 ring-[#1F1712]/35 ${
                        isInterchange ? 'ring-2 ring-[var(--kesari)]' : ''
                      }`}
                    >
                      <span
                        className={`rounded-full border border-[#1F1712]/40 ${
                          isNext ? 'h-4 w-4' : 'h-3 w-3'
                        }`}
                        style={{ backgroundColor: activeLine.color }}
                        aria-hidden="true"
                      />
                    </span>
                  )}
                </button>

                {/* Staggered Station Name Label (Marathi first; small second line in EN/HI) */}
                <div
                  className={`pointer-events-none absolute left-1/2 w-[92px] -translate-x-1/2 text-center leading-tight ${
                    isTop ? 'bottom-[46px]' : 'top-[46px]'
                  }`}
                >
                  <p
                    className={`truncate text-[11px] font-bold ${
                      isNext ? 'text-[var(--kesari-deep)]' : 'text-[#1F1712]'
                    }`}
                  >
                    {st.name.mr}
                  </p>
                  {language !== 'mr' && (
                    <p className="truncate text-[10px] font-medium text-[#5F5248]">
                      {st.name[language]}
                    </p>
                  )}
                  {isPassthrough && (
                    <p className="truncate text-[9px] font-bold text-[var(--kesari-deep)]">
                      {t.passingNoStop}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Realistic Fixed Orange Metro Coach Marker at 35% */}
        <div
          className="pointer-events-none absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
          style={{ left: '35%' }}
          aria-hidden="true"
        >
          <div className="flex h-6 w-10 items-center justify-center gap-0.5 rounded-[6px] border-2 border-[#1F1712] bg-[var(--kesari-deep)] px-1">
            <span className="h-2 w-2 rounded-[1px] bg-white" />
            <span className="h-2 w-2 rounded-[1px] bg-white" />
            <span className="h-2 w-1.5 rounded-[1px] bg-[#D6A23A]" />
          </div>
        </div>
      </div>

      {/* Line Chips (2x2 on <360px, 4-col on mobile/tablet, inline with direction on md+) */}
      <div className="mt-2.5 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="grid grid-cols-2 gap-1.5 min-[360px]:grid-cols-4 md:flex-1" role="group" aria-label="Metro lines">
          {LINES.map((line) => {
            const selected = line.id === lineId;
            return (
              <button
                key={line.id}
                type="button"
                onClick={() => onSelectLine(line.id)}
                aria-pressed={selected}
                className={`inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-[10px] border px-2 text-xs font-bold ${
                  selected
                    ? 'border-2 border-[var(--kesari)] bg-[var(--bg-soft)] text-[#1F1712]'
                    : 'border-[var(--border-warm)] bg-white text-[#1F1712]'
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-[#1F1712]/40 ring-2 ring-white"
                  style={{ backgroundColor: line.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{line.shortName[language]}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleDirection}
          aria-label={`${t.directionLabel}: ${activeLine.directionLabels[direction][language]}`}
          className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] px-3 text-xs font-bold text-[#1F1712] md:w-auto md:min-w-[230px]"
        >
          <span className="truncate">{activeLine.directionLabels[direction][language]}</span>
          <ArrowLeftRight className="h-4 w-4 shrink-0 text-[var(--kesari-deep)]" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
