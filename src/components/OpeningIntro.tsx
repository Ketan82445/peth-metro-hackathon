import React, { useEffect, useRef, useState } from 'react';
import type { Language } from '../data/types';
import type { Translations } from '../i18n';
import { PeshwaiArchEmblem } from './PuneriMotifs';

interface OpeningIntroProps {
  onComplete: () => void;
  language: Language;
  copy: Translations;
  isMuted?: boolean;
}

type IntroPhase = 1 | 2 | 3 | 4 | 5 | 6;

function playSubtleMetroChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.close();
      return;
    }
    const now = ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.05, now + idx * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.45);
    });
    window.setTimeout(() => void ctx.close(), 1200);
  } catch {
    // Ignore audio context restrictions silently
  }
}

/**
 * Full 3D Metro Startup Intro (~7.8s, CSS 3D + Layered SVGs, skippable anytime):
 * 0.0s–1.8s (Phase 1): 3D Metro train arrival on elevated Puneri Bhagwa platform + green signal
 * 2.0s      (Phase 2): Pneumatic doors slide open + warm cabin glow + subtle chime
 * 2.2s–3.4s (Phase 3): 3D camera zoom-in through open doors into metro coach interior
 * 3.4s–5.8s (Phase 4): 3-layer 3D parallax skyline of 5 labeled Pune heritage landmarks
 * 5.8s–7.3s (Phase 5): Final animated reveal of PETH, Pune Metro & PMC logos
 * 7.3s–7.8s (Phase 6): Smooth morph/crossfade directly into PETH web app
 */
export function OpeningIntro({
  onComplete,
  language,
  copy,
  isMuted = false,
}: OpeningIntroProps) {
  const [phase, setPhase] = useState<IntroPhase>(1);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const completedRef = useRef(false);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      finishIntro();
      return;
    }

    const t2 = window.setTimeout(() => {
      setPhase(2);
      if (!isMuted) playSubtleMetroChime();
    }, 2000);
    const t3 = window.setTimeout(() => setPhase(3), 2250);
    const t4 = window.setTimeout(() => setPhase(4), 3400);
    const t5 = window.setTimeout(() => setPhase(5), 5800);
    const t6 = window.setTimeout(() => setPhase(6), 7300);
    const tEnd = window.setTimeout(() => finishIntro(), 7750);

    return () => {
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
      window.clearTimeout(t6);
      window.clearTimeout(tEnd);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMuted]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ rx: Number((-ny * 5).toFixed(2)), ry: Number((nx * 6).toFixed(2)) });
  };

  const introStrings =
    language === 'mr'
      ? {
          ledText: 'पेठ · PETH · पुणे मेट्रो',
          welcomeMicro: 'पुणे मेट्रोमध्ये स्वागत',
          headline: 'पेठ · PETH',
          subline: 'Place Explainer for Transit & Heritage',
          p1: 'मेट्रो आगमन',
          p2: 'दरवाजे उघडले',
          p3: 'डब्यात प्रवेश',
          p4: 'पुण्याचा वारसा',
          p5: 'पेठ · पुणे',
        }
      : language === 'hi'
        ? {
            ledText: 'पेठ · PETH · पुणे मेट्रो',
            welcomeMicro: 'पुणे मेट्रो में आपका स्वागत है',
            headline: 'पेठ · PETH',
            subline: 'Place Explainer for Transit & Heritage',
            p1: 'मेट्रो आगमन',
            p2: 'दरवाज़े खुले',
            p3: 'कोच में प्रवेश',
            p4: 'पुणे विरासत',
            p5: 'पेठ · पुणे',
          }
        : {
            ledText: 'पेठ · PETH · PUNE METRO',
            welcomeMicro: 'Welcome aboard Pune Metro',
            headline: 'पेठ · PETH',
            subline: 'Place Explainer for Transit & Heritage',
            p1: 'Train arriving',
            p2: 'Doors open',
            p3: 'Boarding',
            p4: 'Pune heritage',
            p5: 'PETH',
          };

  const landmarkLabels =
    language === 'mr'
      ? {
          sinhagad: 'सिंहगड किल्ला',
          sppu: 'सावित्रीबाई फुले पुणे विद्यापीठ',
          agakhan: 'आगा खान पॅलेस',
          shaniwar: 'शनिवार वाडा',
          dagdusheth: 'दगडूशेठ हलवाई गणपती मंदिर',
        }
      : language === 'hi'
        ? {
            sinhagad: 'सिंहगढ़ किला',
            sppu: 'सावित्रीबाई फुले पुणे वि.वि.',
            agakhan: 'आगा खान पैलेस',
            shaniwar: 'शनिवार वाड़ा',
            dagdusheth: 'दगडूशेठ हलवाई गणपति मंदिर',
          }
        : {
            sinhagad: 'Sinhagad Fort · सिंहगड किल्ला',
            sppu: 'SPPU Main Building · पुणे विद्यापीठ',
            agakhan: 'Aga Khan Palace · आगा खान पॅलेस',
            shaniwar: 'Shaniwar Wada · शनिवार वाडा',
            dagdusheth: 'Dagdusheth Ganpati · दगडूशेठ गणपती',
          };

  return (
    <div
      data-testid="opening-animation"
      data-phase={phase}
      role="dialog"
      aria-modal="true"
      aria-label="PETH 3D Pune Metro Arrival Introduction"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#FFF4EB] via-[#FFFDF9] to-[#FCE6D2] transition-all duration-500 ${
        phase === 6 ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Paithani geometric top edge */}
      <div className="absolute top-0 inset-x-0 h-1.5 paithani-top-border z-30" />

      {/* Top Bar: Brand + Partner Logos + Always-Accessible Skip Button */}
      <div className="absolute top-4 inset-x-3 sm:inset-x-8 flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-md px-2.5 py-1.5 rounded-2xl border border-[#F1E6DA] shadow-sm">
          <PeshwaiArchEmblem className="w-7 h-7 shrink-0" />
          <span className="font-wordmark text-lg leading-none text-[#1A1412]">
            पेठ
          </span>
          <span className="text-xs font-bold text-[#C84E00]">PETH</span>
          <span className="h-4 w-px bg-[#EAD7C5]" aria-hidden="true" />
          <img
            src="/logos/pune-metro-logo.png"
            alt="Pune Metro"
            className="h-6 w-auto object-contain"
          />
          <img
            src="/logos/pmc-logo.png"
            alt="Pune Municipal Corporation"
            className="h-6 w-auto object-contain"
          />
        </div>

        <button
          type="button"
          onClick={finishIntro}
          className="btn-3d-cream min-h-[44px] shrink-0 px-4 py-2 rounded-full text-[#9A3412] text-sm font-bold cursor-pointer"
        >
          {copy.skip}
        </button>
      </div>

      {/* 3D Perspective Stage */}
      <div className="relative w-full max-w-4xl px-3 sm:px-6 flex flex-col items-center perspective-1200">
        <div
          className="relative w-full aspect-[16/10] sm:aspect-[16/9] rounded-3xl overflow-hidden border-2 border-[#EED9C4] bg-gradient-to-b from-[#FFE6CC] via-[#FFF6EC] to-[#FFFDF9] shadow-[0_28px_60px_-14px_rgba(154,52,18,0.28)] preserve-3d transition-transform duration-300 ease-out"
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          {/* SCENE A (Phases 1–3): 3D Elevated Platform + Arriving Metro Train */}
          <div
            className="absolute inset-0 preserve-3d transition-all duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform:
                phase >= 3
                  ? 'translate3d(0, 0, 420px) scale(2.15)'
                  : 'translate3d(0, 0, 0px) scale(1)',
              opacity: phase >= 4 ? 0 : 1,
              pointerEvents: 'none',
            }}
          >
            <svg
              viewBox="0 0 800 450"
              className="absolute inset-0 w-full h-full"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="introSunrise" cx="52%" cy="40%" r="60%">
                  <stop offset="0%" stopColor="#FF7A1A" stopOpacity="0.45" />
                  <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#FFFDF9" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="viaductGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F5E6D8" />
                  <stop offset="100%" stopColor="#DEC8B4" />
                </linearGradient>
                <linearGradient id="platformFloor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFFDF9" />
                  <stop offset="100%" stopColor="#EAD7C5" />
                </linearGradient>
              </defs>

              <rect width="800" height="450" fill="url(#introSunrise)" />
              <path
                d="M0 245 L110 212 L220 226 L345 198 L490 220 L630 192 L800 218 V330 H0 Z"
                fill="#E8A26F"
                opacity="0.38"
              />
              <path d="M0 0 H800 V54 L760 72 H40 L0 54 Z" fill="#FFFFFF" stroke="#E7D4C0" strokeWidth="2" />
              <rect x="40" y="64" width="720" height="5" fill="#FF6B00" />
              <rect x="40" y="69" width="720" height="3" fill="#E91E63" />

              {[90, 290, 510, 710].map((x) => (
                <g key={x} opacity="0.65">
                  <rect x={x} y="72" width="22" height="260" fill="url(#viaductGrad)" />
                  <rect x={x + 4} y="72" width="4" height="260" fill="#FFFFFF" opacity="0.55" />
                </g>
              ))}

              <g transform="translate(718, 88)">
                <rect x="0" y="0" width="26" height="62" rx="13" fill="#1A1412" />
                <circle
                  cx="13"
                  cy="20"
                  r="6.5"
                  fill={phase >= 2 ? '#22C55E' : '#3F3530'}
                />
                {phase >= 2 && (
                  <circle cx="13" cy="20" r="13" fill="#22C55E" opacity="0.28" />
                )}
                <circle
                  cx="13"
                  cy="42"
                  r="6.5"
                  fill={phase >= 2 ? '#3F3530' : '#FF6B00'}
                />
                <rect x="11" y="62" width="4" height="72" fill="#574C46" />
              </g>

              <polygon points="0,334 800,334 800,450 0,450" fill="url(#platformFloor)" />
              <line x1="0" y1="334" x2="800" y2="334" stroke="#C2591A" strokeWidth="4" />
              <rect x="0" y="346" width="800" height="8" fill="#FF6B00" opacity="0.88" />
              <rect x="0" y="357" width="800" height="3" fill="#E91E63" opacity="0.7" />
              {[120, 240, 360, 480, 600, 720].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="358"
                  x2={x + (x - 400) * 0.35}
                  y2="450"
                  stroke="#D9C3AE"
                  strokeWidth="1.5"
                  opacity="0.6"
                />
              ))}
            </svg>

            {/* 3D-Angled Arriving Pune Metro Train */}
            <div className="absolute inset-x-3 sm:inset-x-8 top-[19%] bottom-[21%] animate-train-3d-arrive preserve-3d">
              <div className="mx-auto w-[76%] h-4 flex items-end justify-around px-6">
                <div className="w-16 sm:w-24 h-3.5 rounded-t-lg bg-gradient-to-b from-[#FFFFFF] to-[#E5D4C3] border border-[#D8C4B0]" />
                <div className="w-20 sm:w-28 h-4 rounded-t-lg bg-gradient-to-b from-[#FFFFFF] to-[#E5D4C3] border border-[#D8C4B0]" />
                <div className="w-16 sm:w-24 h-3.5 rounded-t-lg bg-gradient-to-b from-[#FFFFFF] to-[#E5D4C3] border border-[#D8C4B0]" />
              </div>

              <div className="relative w-full h-[calc(100%-16px)] rounded-t-3xl rounded-b-2xl bg-gradient-to-b from-[#FFFFFF] via-[#FFFDF9] to-[#EFE1D2] border-2 border-[#D8C4B0] shadow-[0_20px_36px_-10px_rgba(26,20,18,0.42)] flex overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-7 sm:h-8 bg-gradient-to-r from-[#FF6B00] via-[#E85D04] to-[#FF6B00] flex items-center justify-center z-20 border-b border-[#C2410C]">
                  <div className="px-3 py-0.5 rounded-md bg-[#1A1412] border border-[#FF8C24]/50 shadow-inner">
                    <span className="text-[10px] sm:text-xs font-bold tracking-wider text-[#FDBA74] tabular-nums">
                      {introStrings.ledText}
                    </span>
                  </div>
                </div>

                <div className="w-[22%] h-full pt-10 pb-3 px-2 sm:px-3 flex flex-col justify-between border-r border-[#E2D0BE]">
                  <div className="h-[58%] rounded-xl bg-gradient-to-b from-[#3A2820] to-[#1A1412] border-2 border-[#D8C4B0] relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25" />
                  </div>
                  <div className="space-y-1">
                    <div className="h-2.5 w-full rounded-full bg-[#E91E63]" />
                    <div className="h-1.5 w-full rounded-full bg-[#FF6B00]" />
                  </div>
                </div>

                <div className="relative flex-1 h-full pt-8 overflow-hidden bg-[#1D130E]">
                  <div className="absolute inset-0 pt-8 bg-gradient-to-b from-[#FFEDD5] via-[#FFF4E6] to-[#FAD8B8] flex flex-col items-center justify-center">
                    <div className="absolute inset-x-0 top-8 h-6 bg-gradient-to-b from-[#FF6B00]/25 to-transparent" />
                    <div className="w-2/3 h-3/5 rounded-2xl border-2 border-[#FF6B00]/35 bg-gradient-to-b from-[#FFE3C2] to-[#FFFDF9] shadow-inner flex items-center justify-center">
                      <span className="font-wordmark text-xs sm:text-sm font-bold text-[#9A3412] px-2 text-center">
                        {introStrings.welcomeMicro}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`absolute inset-y-0 top-7 left-0 w-1/2 bg-gradient-to-b from-[#FFFFFF] to-[#F5E8DC] border-r-2 border-[#BFA894] flex flex-col items-center justify-between py-3 px-2 z-10 shadow-md ${
                      phase >= 2 ? 'animate-door-left' : ''
                    }`}
                  >
                    <div className="w-4/5 h-[62%] rounded-xl border-2 border-[#D2BFA9] bg-gradient-to-b from-[#FFEDD5]/80 to-[#2B1D16]/25 shadow-inner" />
                    <div className="w-full space-y-1">
                      <div className="h-2.5 w-full bg-[#E91E63]" />
                      <div className="h-1.5 w-full bg-[#FF6B00]" />
                    </div>
                  </div>

                  <div
                    className={`absolute inset-y-0 top-7 right-0 w-1/2 bg-gradient-to-b from-[#FFFFFF] to-[#F5E8DC] border-l-2 border-[#BFA894] flex flex-col items-center justify-between py-3 px-2 z-10 shadow-md ${
                      phase >= 2 ? 'animate-door-right' : ''
                    }`}
                  >
                    <div className="w-4/5 h-[62%] rounded-xl border-2 border-[#D2BFA9] bg-gradient-to-b from-[#FFEDD5]/80 to-[#2B1D16]/25 shadow-inner" />
                    <div className="w-full space-y-1">
                      <div className="h-2.5 w-full bg-[#E91E63]" />
                      <div className="h-1.5 w-full bg-[#FF6B00]" />
                    </div>
                  </div>
                </div>

                <div className="w-[24%] h-full pt-10 pb-3 px-2 sm:px-3 flex flex-col justify-between border-l border-[#E2D0BE] bg-gradient-to-r from-[#FFFDF9] to-[#F3E2D1]">
                  <div className="h-[52%] rounded-tr-2xl rounded-bl-xl bg-gradient-to-br from-[#2B1D16] via-[#1A1412] to-[#3A2820] border-2 border-[#D8C4B0] relative overflow-hidden">
                    <div className="absolute -right-2 top-0 w-6 h-full bg-white/12 skew-x-[-18deg]" />
                  </div>
                  <div className="flex items-center justify-end gap-1.5 pr-1">
                    <span className="w-3.5 h-2 rounded-full bg-[#FFF7ED] shadow-[0_0_12px_4px_rgba(255,155,36,0.95)]" />
                    <span className="w-5 h-2.5 rounded-full bg-[#FEF08A] shadow-[0_0_16px_6px_rgba(255,107,0,0.85)]" />
                  </div>
                  <div className="space-y-1">
                    <div className="h-2.5 w-full rounded-full bg-[#E91E63]" />
                    <div className="h-1.5 w-full rounded-full bg-[#FF6B00]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SCENE B (Phases 3–4): Inside the Metro Coach + Panoramic Window */}
          <div
            className={`absolute inset-0 transition-opacity duration-700 ${
              phase >= 3 && phase < 5 ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div className="absolute inset-x-4 sm:inset-x-7 top-10 sm:top-12 bottom-6 sm:bottom-8 rounded-2xl overflow-hidden border-[5px] border-[#2A1E18] bg-gradient-to-b from-[#FFDFC0] via-[#FFF2E2] to-[#F8CFA8] shadow-inner">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 72% 28%, rgba(255,107,0,0.45), rgba(245,158,11,0.16) 42%, transparent 72%)',
                }}
              />

              {/* LAYER 1 (FAR): Sinhagad Fort & Sahyadri Ridge */}
              <div
                className={`absolute inset-y-0 left-0 w-[145%] ${
                  phase >= 4 ? 'animate-skyline-far' : ''
                }`}
              >
                <svg viewBox="0 0 1160 360" className="w-full h-full" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="farRidge3d" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#E68A4C" stopOpacity="0.6" />
                      <stop offset="100%" stopColor="#B45318" stopOpacity="0.78" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0 240 L120 198 L220 182 L270 148 L335 148 L352 162 L440 196 L590 175 L730 192 L855 152 L925 152 L960 176 L1080 198 L1160 210 V360 H0 Z"
                    fill="url(#farRidge3d)"
                  />
                  <rect x="278" y="136" width="48" height="14" rx="2" fill="#9A3412" opacity="0.78" />
                  <rect x="288" y="128" width="12" height="10" fill="#9A3412" opacity="0.78" />
                </svg>
                <span className="absolute top-[28%] left-[21%] px-2.5 py-0.5 rounded-full bg-[#1A1412]/72 backdrop-blur-xs text-[10px] sm:text-xs font-semibold text-[#FFEDD5] whitespace-nowrap">
                  {landmarkLabels.sinhagad}
                </span>
              </div>

              {/* LAYER 2 (MID): SPPU Main Building Clock Tower + Aga Khan Palace */}
              <div
                className={`absolute inset-y-0 left-0 w-[170%] ${
                  phase >= 4 ? 'animate-skyline-mid' : ''
                }`}
              >
                <svg viewBox="0 0 1360 360" className="w-full h-full" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="midPune3d" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#9A3412" />
                      <stop offset="100%" stopColor="#5C200B" />
                    </linearGradient>
                  </defs>
                  <g transform="translate(210, 0)">
                    <path
                      d="M0 310 V218 H52 V192 L68 128 L84 192 V218 H148 V310 Z"
                      fill="url(#midPune3d)"
                    />
                    <circle cx="68" cy="176" r="7" fill="#FFEDD5" />
                    <polygon points="10,218 30,192 50,218" fill="url(#midPune3d)" />
                    <polygon points="94,218 118,192 142,218" fill="url(#midPune3d)" />
                  </g>
                  <g transform="translate(760, 0)">
                    <rect x="0" y="210" width="230" height="100" fill="url(#midPune3d)" />
                    <path
                      d="M18 310 V252 C18 234 44 234 44 252 V310 M64 310 V252 C64 234 90 234 90 252 V310 M110 310 V252 C110 234 136 234 136 252 V310 M156 310 V252 C156 234 182 234 182 252 V310 M202 310 V252 C202 234 220 234 220 252 V310"
                      fill="#FFDFC0"
                      opacity="0.72"
                    />
                    <rect x="6" y="186" width="14" height="24" fill="url(#midPune3d)" />
                    <rect x="210" y="186" width="14" height="24" fill="url(#midPune3d)" />
                  </g>
                </svg>
                <span className="absolute top-[41%] left-[15%] px-2.5 py-0.5 rounded-full bg-[#9A3412]/88 text-[10px] sm:text-xs font-semibold text-white shadow-sm whitespace-nowrap">
                  {landmarkLabels.sppu}
                </span>
                <span className="absolute top-[45%] left-[56%] px-2.5 py-0.5 rounded-full bg-[#9A3412]/88 text-[10px] sm:text-xs font-semibold text-white shadow-sm whitespace-nowrap">
                  {landmarkLabels.agakhan}
                </span>
              </div>

              {/* LAYER 3 (FOREGROUND): Shaniwar Wada + Dagdusheth Ganpati Mandir */}
              <div
                className={`absolute inset-y-0 left-0 w-[195%] ${
                  phase >= 4 ? 'animate-skyline-fore' : ''
                }`}
              >
                <svg viewBox="0 0 1560 360" className="w-full h-full" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="forePune3d" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B1A0E" />
                      <stop offset="100%" stopColor="#1A1412" />
                    </linearGradient>
                  </defs>
                  <g transform="translate(150, 0)">
                    <path
                      d="M0 350 V222 H42 V202 H68 V222 H126 V202 H152 V222 H198 V350 Z"
                      fill="url(#forePune3d)"
                    />
                    <path
                      d="M68 350 V272 C68 246 97 236 97 236 C97 236 126 246 126 272 V350 Z"
                      fill="#FF6B00"
                      opacity="0.88"
                    />
                    <path d="M58 202 L97 180 L136 202 Z" fill="url(#forePune3d)" />
                  </g>
                  <g transform="translate(880, 0)">
                    <path
                      d="M0 350 V255 H24 V228 L48 188 L72 152 L96 188 L120 228 V255 H144 V350 Z"
                      fill="url(#forePune3d)"
                    />
                    <circle cx="72" cy="142" r="6" fill="#F59E0B" />
                    <path d="M72 128 V138" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
                    <path
                      d="M48 350 V284 C48 268 96 268 96 284 V350 Z"
                      fill="#FF8C24"
                      opacity="0.9"
                    />
                  </g>
                  <rect x="0" y="328" width="1560" height="32" fill="#1A1412" />
                  <rect x="0" y="326" width="1560" height="3" fill="#FF6B00" />
                </svg>

                <span className="absolute bottom-[16%] left-[10%] px-2.5 py-1 rounded-lg bg-[#1A1412]/88 border border-[#FF6B00]/60 text-[10px] sm:text-xs font-bold text-[#FDBA74] shadow-md whitespace-nowrap">
                  {landmarkLabels.shaniwar}
                </span>
                <span className="absolute bottom-[16%] left-[56%] px-2.5 py-1 rounded-lg bg-[#1A1412]/88 border border-[#F59E0B]/60 text-[10px] sm:text-xs font-bold text-[#FDE68A] shadow-md whitespace-nowrap">
                  {landmarkLabels.dagdusheth}
                </span>
              </div>

              {/* Floating Warm Kesari Dust Motes */}
              <div className="pointer-events-none absolute inset-0">
                <span className="absolute top-[22%] left-[26%] w-2 h-2 rounded-full bg-[#FF8C24]/75 animate-mote" />
                <span
                  className="absolute top-[34%] left-[62%] w-1.5 h-1.5 rounded-full bg-[#F59E0B]/80 animate-mote"
                  style={{ animationDelay: '0.7s' }}
                />
                <span
                  className="absolute top-[18%] left-[78%] w-2.5 h-2.5 rounded-full bg-[#FF6B00]/60 animate-mote"
                  style={{ animationDelay: '1.3s' }}
                />
              </div>

              {/* Floating Headline Inside Panoramic Window */}
              <div className="absolute top-3 inset-x-3 flex justify-center z-20 pointer-events-none">
                <div className="px-4 py-1.5 rounded-2xl bg-[#1A1412]/82 backdrop-blur-md border border-white/15 text-center shadow-lg">
                  <p className="font-wordmark font-bold text-base sm:text-lg text-white">
                    {introStrings.headline}
                  </p>
                  <p className="text-[10px] sm:text-xs text-[#FDBA74]">{introStrings.subline}</p>
                </div>
              </div>
            </div>

            {/* 3D Metro Coach Interior Frame: Curved Bhagwa Ceiling & Swaying Grab Straps */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-11 sm:h-13 bg-gradient-to-b from-[#2A1D17] via-[#3A2820] to-[#1A1412] border-b-2 border-[#FF6B00] flex items-center justify-around px-12 z-20">
              <div className="absolute inset-x-6 bottom-2 h-1.5 rounded-full bg-gradient-to-b from-[#E5D4C3] to-[#9E8A78]" />
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="relative top-4 flex flex-col items-center animate-strap-sway"
                  style={{ animationDelay: `${i * 0.35}s` }}
                >
                  <div className="w-1 h-5 bg-[#574C46]" />
                  <div className="w-5 h-5 rounded-full border-[3px] border-[#FF6B00] bg-transparent shadow-sm" />
                </div>
              ))}
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 sm:h-8 bg-gradient-to-t from-[#1A1412] to-[#2C1F19] border-t border-[#FF6B00]/40 flex items-center justify-between px-6">
              <div className="h-1.5 w-24 rounded-full bg-[#E91E63]" />
              <div className="h-1.5 w-24 rounded-full bg-[#FF6B00]" />
            </div>
          </div>

          {/* SCENE C (Phase 5–6): Final Animated Logo Showcase (PETH + Pune Metro + PMC) */}
          {phase >= 5 && (
            <div className="animate-final-logo-reveal absolute inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-[#FFFFFF] via-[#FFF9F2] to-[#FFE9D4] px-4 text-center">
              <div className="flex items-center justify-center gap-4 sm:gap-7">
                <img
                  src="/logos/pune-metro-logo.png"
                  alt="Pune Metro"
                  className="h-16 sm:h-24 w-auto object-contain drop-shadow-sm"
                />
                <div className="flex flex-col items-center rounded-2xl border-2 border-[#E8731A] bg-white px-4 py-2.5 shadow-sm">
                  <PeshwaiArchEmblem className="h-9 w-9 sm:h-11 sm:w-11" />
                  <span className="font-wordmark mt-0.5 text-[28px] sm:text-[34px] leading-none text-[#1F1712]">
                    पेठ
                  </span>
                  <span className="text-xs font-bold text-[#C84E00]">PETH</span>
                </div>
                <img
                  src="/logos/pmc-logo.png"
                  alt="Pune Municipal Corporation"
                  className="h-16 sm:h-24 w-auto object-contain drop-shadow-sm"
                />
              </div>
              <p className="mt-3 text-sm sm:text-base font-bold text-[#C84E00]">
                Place Explainer for Transit &amp; Heritage
              </p>
              <p className="font-wordmark mt-1 text-lg sm:text-xl text-[#1F1712]">
                पुणे तिथे काय उणे
              </p>
            </div>
          )}
        </div>

        {/* 5-Step Choreographed Timeline Indicator */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#574C46]">
          <span className={phase === 1 ? 'text-[#9A3412] font-bold' : ''}>
            {introStrings.p1}
          </span>
          <span aria-hidden="true">·</span>
          <span className={phase === 2 ? 'text-[#9A3412] font-bold' : ''}>
            {introStrings.p2}
          </span>
          <span aria-hidden="true">·</span>
          <span className={phase === 3 ? 'text-[#9A3412] font-bold' : ''}>
            {introStrings.p3}
          </span>
          <span aria-hidden="true">·</span>
          <span className={phase === 4 ? 'text-[#9A3412] font-bold' : ''}>
            {introStrings.p4}
          </span>
          <span aria-hidden="true">·</span>
          <span className={phase >= 5 ? 'text-[#9A3412] font-bold' : ''}>
            {introStrings.p5}
          </span>
        </div>
      </div>
    </div>
  );
}
