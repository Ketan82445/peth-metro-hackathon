import { useState } from 'react';
import { MoreVertical } from 'lucide-react';
import type { CommuterMode, Language } from '../data/types';
import type { Translations } from '../i18n';
import { PeshwaiArchEmblem } from './PuneriMotifs';

interface TopBarProps {
  language: Language;
  onSelectLanguage: (l: Language) => void;
  isLive: boolean;
  audioFirst: boolean;
  onToggleAudioFirst: () => void;
  commuterMode: CommuterMode;
  onSelectCommuterMode: (m: CommuterMode) => void;
  demoSpeed: 0 | 1 | 4;
  onSelectDemoSpeed: (s: 0 | 1 | 4) => void;
  onReplayIntro: () => void;
  onToggleLandmarks: () => void;
  onToggleTelemetry: () => void;
  t: Translations;
}

const LANG_BUTTONS: Array<{ code: Language; label: string; aria: string }> = [
  { code: 'en', label: 'EN', aria: 'English' },
  { code: 'hi', label: 'हिं', aria: 'Hindi' },
  { code: 'mr', label: 'मरा', aria: 'Marathi' },
];

export function TopBar({
  language,
  onSelectLanguage,
  isLive,
  audioFirst,
  onToggleAudioFirst,
  commuterMode,
  onSelectCommuterMode,
  demoSpeed,
  onSelectDemoSpeed,
  onReplayIntro,
  onToggleLandmarks,
  onToggleTelemetry,
  t,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-warm)] border-t-4 border-t-[var(--kesari)] bg-white">
      <div className="mx-auto flex max-w-md items-center justify-between gap-1.5 px-2.5 py-2 sm:px-4 md:max-w-2xl lg:max-w-5xl">
        {/* Wordmark "पेठ" over "PETH" (Yatra One >= 28px) + Status Pill */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <PeshwaiArchEmblem className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
          <div className="flex flex-col leading-none">
            <span className="font-wordmark text-[26px] leading-[1.05] text-[#1F1712] sm:text-[28px]">
              पेठ
            </span>
            <span className="font-wordmark text-[10px] font-bold text-[var(--kesari-deep)] sm:text-[11px]">
              PETH
            </span>
          </div>

          <span
            className="inline-flex min-h-[28px] shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-soft)] px-2 text-xs font-semibold text-[#1F1712]"
            role="status"
            aria-label={isLive ? t.statusLive : t.statusTextOnly}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: isLive ? '#123A3D' : '#E8731A' }}
              aria-hidden="true"
            />
            <span className="hidden min-[360px]:inline">
              {isLive ? t.statusLive : t.statusTextOnly}
            </span>
          </span>
        </div>

        {/* Language Switch + Overflow Menu */}
        <div className="relative flex shrink-0 items-center gap-1 sm:gap-1.5">
          <div
            className="inline-flex rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-soft)] p-0.5"
            role="group"
            aria-label="Language"
          >
            {LANG_BUTTONS.map((btn) => {
              const active = language === btn.code;
              return (
                <button
                  key={btn.code}
                  type="button"
                  onClick={() => onSelectLanguage(btn.code)}
                  aria-label={btn.aria}
                  aria-pressed={active}
                  className={`min-h-[44px] min-w-[34px] rounded-[8px] px-1.5 text-xs font-bold min-[360px]:min-w-[40px] min-[360px]:px-2 ${
                    active
                      ? 'bg-[var(--kesari-deep)] text-white'
                      : 'text-[#1F1712] hover:bg-white'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label={t.menuLabel}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--border-warm)] bg-white text-[#1F1712]"
          >
            <MoreVertical className="h-5 w-5 text-[var(--kesari-deep)]" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-[52px] z-40 w-64 rounded-[12px] border border-[var(--border-warm)] bg-white p-2"
            >
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={audioFirst}
                onClick={() => {
                  onToggleAudioFirst();
                  setMenuOpen(false);
                }}
                className="flex min-h-[44px] w-full items-center justify-between rounded-[8px] px-3 text-left text-sm font-semibold text-[#1F1712] hover:bg-[var(--bg-soft)]"
              >
                <span>{t.audioFirst}</span>
                <span className="text-xs font-bold text-[var(--kesari-deep)]">
                  {audioFirst ? 'ON' : 'OFF'}
                </span>
              </button>

              <div className="my-1 border-t border-[var(--border-warm)] pt-1">
                <div className="flex gap-1 p-1">
                  {(
                    [
                      { id: 'daily', label: t.quickCommuter },
                      { id: 'newcomer', label: t.explorer },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={commuterMode === m.id}
                      onClick={() => onSelectCommuterMode(m.id)}
                      className={`min-h-[44px] flex-1 rounded-[8px] px-2 text-xs font-bold ${
                        commuterMode === m.id
                          ? 'bg-[var(--kesari-deep)] text-white'
                          : 'border border-[var(--border-warm)] bg-[var(--bg-app)] text-[#1F1712]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="my-1 border-t border-[var(--border-warm)] pt-1">
                <p className="px-3 py-1 text-xs font-semibold text-[#5F5248]">
                  {t.demoRide}
                </p>
                <div className="flex gap-1 px-1 pb-1">
                  {(
                    [
                      { s: 0, label: t.demoOff },
                      { s: 1, label: t.demo1x },
                      { s: 4, label: t.demo4x },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.s}
                      type="button"
                      aria-pressed={demoSpeed === opt.s}
                      onClick={() => onSelectDemoSpeed(opt.s)}
                      className={`min-h-[44px] flex-1 rounded-[8px] px-2 text-xs font-bold ${
                        demoSpeed === opt.s
                          ? 'bg-[var(--kesari-deep)] text-white'
                          : 'border border-[var(--border-warm)] bg-[var(--bg-app)] text-[#1F1712]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-1 space-y-1 border-t border-[var(--border-warm)] pt-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleLandmarks();
                    setMenuOpen(false);
                  }}
                  className="flex min-h-[44px] w-full items-center rounded-[8px] px-3 text-left text-sm font-semibold text-[#1F1712] hover:bg-[var(--bg-soft)]"
                >
                  {t.landmarksTitle}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onReplayIntro();
                    setMenuOpen(false);
                  }}
                  className="flex min-h-[44px] w-full items-center rounded-[8px] px-3 text-left text-sm font-semibold text-[#1F1712] hover:bg-[var(--bg-soft)]"
                >
                  {t.replayIntro}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleTelemetry();
                    setMenuOpen(false);
                  }}
                  className="flex min-h-[44px] w-full items-center rounded-[8px] px-3 text-left text-sm font-semibold text-[#1F1712] hover:bg-[var(--bg-soft)]"
                >
                  {t.telemetryTitle}
                </button>
              </div>

              <div className="mt-1 border-t border-[var(--border-warm)] px-3 pt-2 pb-1 text-xs leading-relaxed text-[#5F5248]">
                <p className="font-semibold text-[#1F1712]">{t.aboutPethLine}</p>
                <p className="mt-1 font-semibold text-[var(--kesari-deep)]">
                  पुणे तिथे काय उणे — {t.tadkaGloss}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
