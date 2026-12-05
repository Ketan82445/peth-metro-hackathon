import { useEffect, useState } from 'react';
import type { MetroLine } from '../data/types';
import type { Translations } from '../i18n';
import { PaithaniBorder } from './PuneriMotifs';

interface IntroOverlayProps {
  activeLine: MetroLine;
  t: Translations;
  onDone: () => void;
}

export function IntroOverlay({ activeLine, t, onDone }: IntroOverlayProps) {
  const [phase, setPhase] = useState<'arrive' | 'window'>('arrive');

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      onDone();
      return;
    }

    const windowTimer = window.setTimeout(() => setPhase('window'), 1750);
    const endTimer = window.setTimeout(onDone, 4200);
    return () => {
      window.clearTimeout(windowTimer);
      window.clearTimeout(endTimer);
    };
  }, [onDone]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PETH Opening Sequence"
      className="intro-dialog-out fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FFF8F1] px-4 text-[#1F1712]"
    >
      <div className="absolute right-4 top-4">
        <button
          type="button"
          onClick={onDone}
          className="min-h-[44px] rounded-[10px] border-2 border-[var(--kesari)] bg-white px-4 text-sm font-bold text-[#1F1712]"
        >
          {t.skip}
        </button>
      </div>

      <div className="w-full max-w-sm overflow-hidden rounded-[12px] border-2 border-[var(--kesari)] bg-white">
        <PaithaniBorder />

        {/* Realistic Metro Station -> Doors Opening -> Entering Into Window Scene */}
        <div className="relative h-[240px] w-full overflow-hidden bg-[#D6EAF5]">
          {/* Animated camera perspective: approaches doors then enters coach toward the window */}
          <div className="intro-enter-coach relative h-full w-full">
            <svg
              viewBox="0 0 400 240"
              preserveAspectRatio="xMidYMid slice"
              className="h-full w-full"
              aria-hidden="true"
            >
              {/* Bright Pune Sky + Parvati/Sahyadri Hills */}
              <rect width="400" height="165" fill="#D5E9F4" />
              <rect y="110" width="400" height="55" fill="#EBF4F8" />
              <circle cx="332" cy="42" r="16" fill="#F5B041" />
              <path
                d="M0 148 L75 112 L155 138 L245 104 L330 132 L400 118 L400 170 L0 170 Z"
                fill="#7D9E97"
              />

              {/* Platform concrete deck & tactile edge strip (before entering train) */}
              <rect y="188" width="400" height="52" fill="#E6DDD3" />
              <rect y="188" width="400" height="6" fill="#D6A23A" />
              <line x1="0" y1="202" x2="400" y2="202" stroke="#C8B9AA" strokeWidth="1" />

              {/* Overhead OHE Wire */}
              <line x1="0" y1="18" x2="400" y2="18" stroke="#4D5459" strokeWidth="1.5" />

              {/* Arriving Pune Metro White-and-Bhagwa Carriage */}
              <g className="intro-train-arrive">
                {/* Coach shell & rounded roofline */}
                <rect x="12" y="24" width="376" height="164" rx="10" fill="#FFFFFF" stroke="#CFC4B8" strokeWidth="2" />
                {/* Roof HVAC & Pantograph */}
                <rect x="86" y="18" width="64" height="7" rx="2" fill="#9AA3A8" />
                <rect x="250" y="18" width="64" height="7" rx="2" fill="#9AA3A8" />
                {/* Bhagwa Orange & Active Line Livery Stripes */}
                <rect x="12" y="138" width="376" height="16" fill="#E8731A" />
                <rect x="12" y="154" width="376" height="5" fill={activeLine.color} />

                {/* Left & Right Side Passenger Windows showing white seats */}
                <rect x="28" y="48" width="68" height="74" rx="8" fill="#E9F2F7" stroke="#2D2621" strokeWidth="3" />
                <rect x="304" y="48" width="68" height="74" rx="8" fill="#E9F2F7" stroke="#2D2621" strokeWidth="3" />
                <line x1="50" y1="50" x2="50" y2="120" stroke="#E8731A" strokeWidth="2.5" />
                <line x1="350" y1="50" x2="350" y2="120" stroke="#E8731A" strokeWidth="2.5" />

                {/* Central Coach Doorway / Window Seat Interior */}
                <defs>
                  <clipPath id="intro-coach-opening">
                    <rect x="116" y="34" width="168" height="150" rx="8" />
                  </clipPath>
                </defs>

                <g clipPath="url(#intro-coach-opening)">
                  {/* Warm bright coach interior surrounding the panoramic Metro window */}
                  <rect x="116" y="34" width="168" height="150" fill="#FFF7EE" />
                  {/* Realistic curved white window frame + bhagwa safety rail inside carriage */}
                  <rect x="124" y="42" width="152" height="106" rx="14" fill="#D5E9F4" stroke="#2A211C" strokeWidth="4" />
                  <path
                    d="M126 54 Q163 40 200 54 Q237 40 274 54"
                    fill="none"
                    stroke="#E8731A"
                    strokeWidth="2"
                  />

                  {/* ALL 5 FAMOUS PUNE HERITAGE PLACES SWEEPING INTO THE WINDOW */}
                  <g className="intro-landmarks-sweep">
                    {/* 1. Sinhagad Fort */}
                    <g transform="translate(10, 0)">
                      <path d="M0 132 L38 78 L78 132 Z" fill="#5D7D75" />
                      <rect x="25" y="74" width="28" height="8" fill="#46382E" />
                      <line x1="39" y1="60" x2="39" y2="74" stroke="#2A211C" strokeWidth="1.5" />
                      <polygon points="39,60 52,64 39,68" fill="#E8731A" />
                    </g>

                    {/* 2. Shaniwar Wada */}
                    <g transform="translate(108, 0)">
                      <rect x="0" y="92" width="66" height="40" fill="#705A4A" />
                      <rect x="-4" y="86" width="16" height="46" fill="#5C493B" />
                      <rect x="54" y="86" width="16" height="46" fill="#5C493B" />
                      <path d="M22 132 V104 Q33 94 44 104 V132 Z" fill="#2A1D14" />
                      <rect x="16" y="76" width="34" height="16" fill="#EFE4D2" />
                    </g>

                    {/* 3. Dagdusheth Halwai Ganpati Temple */}
                    <g transform="translate(202, 0)">
                      <rect x="8" y="98" width="52" height="34" fill="#FFF2DC" stroke="#C89342" strokeWidth="1" />
                      <polygon points="34,54 14,98 54,98" fill="#D6A23A" />
                      <circle cx="34" cy="52" r="3.5" fill="#E8731A" />
                      <path d="M26 132 V112 Q34 104 42 112 V132 Z" fill="#E8731A" />
                    </g>

                    {/* 4. Savitribai Phule Pune University (SPPU) */}
                    <g transform="translate(284, 0)">
                      <rect x="0" y="100" width="84" height="32" fill="#D5C8B8" />
                      <rect x="34" y="60" width="16" height="72" fill="#C4B3A0" />
                      <polygon points="34,60 42,42 50,60" fill="#E8731A" />
                      <circle cx="42" cy="74" r="4" fill="#FFFFFF" stroke="#2A211C" strokeWidth="1" />
                    </g>

                    {/* 5. Aga Khan Palace */}
                    <g transform="translate(392, 0)">
                      <rect x="0" y="96" width="76" height="36" fill="#FFFFFF" stroke="#CFC4B8" strokeWidth="1" />
                      <path d="M12 132 V110 Q18 103 24 110 V132 M32 132 V110 Q38 103 44 110 V132 M52 132 V110 Q58 103 64 110 V132" fill="#465E59" />
                      <path d="M24 96 Q38 78 52 96 Z" fill="#E8731A" />
                    </g>

                    {/* Foreground Viaduct Parapet Rail moving with window */}
                    <rect x="-40" y="130" width="600" height="20" fill="#D8CFC5" />
                    <line x1="-40" y1="130" x2="560" y2="130" stroke="#E8731A" strokeWidth="2.5" />
                  </g>

                  {/* Metro Interior Window Sill + Orange Handrail */}
                  <rect x="116" y="148" width="168" height="36" fill="#F2E7DC" />
                  <rect x="128" y="158" width="144" height="6" rx="3" fill="#E8731A" />

                  {/* Sliding Twin Metro Doors (Slide Open Left & Right) */}
                  <g className="intro-door-left">
                    <rect x="116" y="34" width="84" height="150" fill="#E8E4DF" stroke="#7A716A" strokeWidth="1.5" />
                    <rect x="126" y="48" width="58" height="78" rx="6" fill="#C6DDE9" stroke="#2A211C" strokeWidth="2" />
                    <rect x="192" y="42" width="6" height="136" fill="#E8731A" />
                  </g>
                  <g className="intro-door-right">
                    <rect x="200" y="34" width="84" height="150" fill="#E8E4DF" stroke="#7A716A" strokeWidth="1.5" />
                    <rect x="216" y="48" width="58" height="78" rx="6" fill="#C6DDE9" stroke="#2A211C" strokeWidth="2" />
                    <rect x="202" y="42" width="6" height="136" fill="#E8731A" />
                  </g>
                </g>

                {/* Doorway stainless steel arch frame */}
                <rect x="114" y="32" width="172" height="154" rx="8" fill="none" stroke="#857B73" strokeWidth="3" />
              </g>
            </svg>
          </div>
        </div>

        {/* Bottom Welcome Card with Full Name of PETH */}
        <div className="border-t border-[var(--border-warm)] border-l-4 border-l-[var(--kesari)] bg-white px-4 py-3 text-center">
          <p className="font-wordmark text-[28px] leading-[1.15] text-[#1F1712]">
            {phase === 'window' ? 'पुणे तिथे काय उणे' : 'पेठ'}
          </p>
          <p className="mt-1 text-xs font-bold text-[var(--kesari-deep)]">
            PETH — {t.puneFromWindowSeat}
          </p>
          {phase === 'arrive' && (
            <p className="mt-0.5 text-[11px] font-semibold text-[#5F5248]">
              पुणे तिथे काय उणे
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
