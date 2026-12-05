import { useState } from 'react';
import { ExternalLink, Play, X } from 'lucide-react';
import { LANDMARKS } from '../data';
import type {
  BudgetBreakdown,
  FallbackLevel,
  Language,
  ServerCapabilities,
} from '../data/types';
import type { Translations } from '../i18n';
import { toLocaleDigits } from '../utils/format';
import { PaithaniBorder } from './PuneriMotifs';

interface LandmarksDrawerProps {
  language: Language;
  t: Translations;
  onPlayText?: (text: string) => void;
  onClose: () => void;
}

export function LandmarksDrawer({ language, t, onPlayText, onClose }: LandmarksDrawerProps) {
  const [selectedId, setSelectedId] = useState(LANDMARKS[0].id);
  const selected = LANDMARKS.find((l) => l.id === selectedId) ?? LANDMARKS[0];

  return (
    <section
      aria-label={t.landmarksTitle}
      className="rounded-[12px] border border-[var(--kesari)] bg-white p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[#1F1712]">{t.landmarksTitle}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeLabel}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] text-[#1F1712]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {LANDMARKS.map((lm) => (
          <button
            key={lm.id}
            type="button"
            aria-pressed={lm.id === selected.id}
            onClick={() => setSelectedId(lm.id)}
            className={`min-h-[44px] rounded-[10px] border px-3 text-xs font-bold ${
              lm.id === selected.id
                ? 'border-[var(--kesari-deep)] bg-[var(--kesari-deep)] text-white'
                : 'border-[var(--border-warm)] bg-[var(--bg-app)] text-[#1F1712]'
            }`}
          >
            {lm.name[language]}
          </button>
        ))}
      </div>

      <div className="mt-3 overflow-hidden rounded-[10px] border border-[var(--border-warm)] border-l-4 border-l-[var(--kesari)] bg-[#FFF8EB] text-[#1F1712]">
        <PaithaniBorder />
        <div className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-then text-lg font-bold">{selected.name[language]}</h3>
            <span className="text-xs font-bold text-[var(--kesari-deep)]">
              {toLocaleDigits(selected.year, language)}
            </span>
          </div>
          <p className="mt-1 text-xs font-bold text-[#123A3D]">
            {t.nearestMetro}: {selected.nearestStation[language]}
          </p>
          <p className="font-then mt-2 text-base font-medium leading-[1.65]">
            {selected.summary[language]}
          </p>
          <p className="font-then mt-2 text-sm leading-[1.65]">
            <strong>{t.thenLabel}:</strong> {selected.thenText[language]}
          </p>
          <p className="mt-1 text-sm leading-[1.65]">
            <strong>{t.nowLabel}:</strong> {selected.nowText[language]}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {onPlayText && (
              <button
                type="button"
                onClick={() => onPlayText(`${selected.thenText[language]} ${selected.nowText[language]}`)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[var(--kesari-deep)] px-3.5 text-xs font-bold text-white"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.playAnswer}</span>
              </button>
            )}
            <a
              href={selected.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ticket-chip inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--border-warm)] bg-white px-4 text-xs font-bold text-[#1F1712]"
            >
              <span>{selected.sourceTitle}</span>
              <ExternalLink className="h-3.5 w-3.5 text-[var(--kesari-deep)]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

interface TelemetryDrawerProps {
  fallbackLevel: FallbackLevel;
  capabilities: ServerCapabilities | null;
  modelUsed: string | null;
  ttsModelUsed: string | null;
  lastNarrateLatencyMs: number | null;
  lastTtsLatencyMs: number | null;
  budgetBreakdown: BudgetBreakdown | null;
  observedWps: Record<Language, number>;
  t: Translations;
  onClose: () => void;
}

export function TelemetryDrawer({
  fallbackLevel,
  capabilities,
  modelUsed,
  ttsModelUsed,
  lastNarrateLatencyMs,
  lastTtsLatencyMs,
  budgetBreakdown,
  observedWps,
  t,
  onClose,
}: TelemetryDrawerProps) {
  return (
    <section
      aria-label={t.telemetryTitle}
      className="rounded-[12px] border border-[var(--border-warm)] bg-white p-4 text-xs text-[#1F1712]"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[var(--kesari-deep)]">{t.telemetryTitle}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeLabel}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] text-[#1F1712]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {([1, 2, 3, 4] as const).map((lvl) => (
          <div
            key={lvl}
            className={`rounded-[10px] border px-3 py-2 font-bold ${
              lvl === fallbackLevel
                ? 'border-[var(--kesari)] bg-[var(--bg-soft)] text-[var(--kesari-deep)]'
                : 'border-[var(--border-warm)] bg-[var(--bg-app)] text-[#5F5248]'
            }`}
          >
            {t.tiers[lvl]}
          </div>
        ))}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] p-3">
          <p className="font-bold text-[#5F5248]">{t.modelsLabel}</p>
          <p className="mt-1">Text: {modelUsed ?? capabilities?.model ?? 'offline'}</p>
          <p>TTS: {ttsModelUsed ?? capabilities?.ttsModels?.[0] ?? 'offline'}</p>
        </div>

        <div className="rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] p-3">
          <p className="font-bold text-[#5F5248]">{t.latenciesLabel}</p>
          <p className="mt-1">/api/narrate: {lastNarrateLatencyMs ?? '—'} ms</p>
          <p>/api/tts: {lastTtsLatencyMs ?? '—'} ms</p>
        </div>

        <div className="rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] p-3">
          <p className="font-bold text-[#5F5248]">{t.budgetMathLabel}</p>
          <p className="mt-1">
            {budgetBreakdown
              ? `(${budgetBreakdown.etaSeconds} - ${budgetBreakdown.expectedLatencySec} - ${budgetBreakdown.closingReserveSec}) × ${budgetBreakdown.wps} × 0.85 = ${budgetBreakdown.wordBudget} words`
              : 'Offline fallback active'}
          </p>
        </div>

        <div className="rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] p-3">
          <p className="font-bold text-[#5F5248]">{t.wpsLabel}</p>
          <p className="mt-1">
            EN {observedWps.en} | HI {observedWps.hi} | MR {observedWps.mr}
          </p>
          <p className="mt-1 text-[#5F5248]">
            {t.stubsLabel}: none (live endpoints)
          </p>
        </div>
      </div>
    </section>
  );
}
