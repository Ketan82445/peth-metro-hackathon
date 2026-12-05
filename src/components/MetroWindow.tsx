import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import {
  ArrowRight,
  Camera,
  Captions,
  CaptionsOff,
  Pause,
  Play,
  Type,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language, MetroSegment, SkylineTheme } from '../data/types';
import type { Translations } from '../i18n';
import {
  compressImageFile,
  compressVideoFrame,
  type CompressedImage,
} from '../utils/image';
import { PaithaniBorder } from './PuneriMotifs';

interface MetroWindowProps {
  activeSegment: MetroSegment;
  speedKmh: number;
  language: Language;
  t: Translations;
  activeCaptionText: string;
  isClosingLineActive: boolean;
  isPlaying: boolean;
  voiceUnlocked: boolean;
  onUnlockAudio: () => void;
  onTogglePlay: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  captionsEnabled: boolean;
  onToggleCaptions: () => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  onNextFact: () => void;
  showNextFact: boolean;
  cameraOpen: boolean;
  onSetCameraOpen: (open: boolean) => void;
  onAttachImage: (img: CompressedImage) => void;
}

function getTimeOfDayPalette(hourFloat: number): {
  sky: string;
  horizon: string;
  cloud: string;
  farHill: string;
  midHill: string;
  buildingMain: string;
  buildingAccent: string;
  windowLit: string;
  viaduct: string;
  isNight: boolean;
} {
  if (hourFloat >= 6 && hourFloat < 17.5) {
    // Realistic bright Pune daylight
    return {
      sky: '#CBE3F2',
      horizon: '#EAF3F8',
      cloud: '#FFFFFF',
      farHill: '#7C9C95',
      midHill: '#396159',
      buildingMain: '#5C4F46',
      buildingAccent: '#D9C8B8',
      windowLit: '#E8731A',
      viaduct: '#DDD3C8',
      isNight: false,
    };
  }
  if (hourFloat >= 17.5 && hourFloat < 19) {
    // Realistic Bhagwa Golden Hour Dusk
    return {
      sky: '#E8731A',
      horizon: '#F5B869',
      cloud: '#FFD7A3',
      farHill: '#7D4120',
      midHill: '#3D2722',
      buildingMain: '#281C18',
      buildingAccent: '#5E3D2E',
      windowLit: '#FFF3D1',
      viaduct: '#4A3A31',
      isNight: false,
    };
  }
  // Clear Pune Evening/Night with subtle morpankhi dark sky
  return {
    sky: '#12292D',
    horizon: '#1E3C40',
    cloud: '#24464A',
    farHill: '#0E2024',
    midHill: '#172E31',
    buildingMain: '#0F1A1C',
    buildingAccent: '#233638',
    windowLit: '#F0AF48',
    viaduct: '#242B2D',
    isNight: true,
  };
}

function ArchSkylineArt({
  theme,
  speedKmh,
  isPlaying,
}: {
  theme: SkylineTheme;
  speedKmh: number;
  isPlaying: boolean;
}) {
  const now = typeof Date !== 'undefined' ? new Date() : null;
  const hourFloat = now ? now.getHours() + now.getMinutes() / 60 : 12;
  const pal = getTimeOfDayPalette(hourFloat);
  const moving = isPlaying && speedKmh > 0;
  const driftSec = moving ? Math.max(8, Math.round(28 - Math.min(20, speedKmh / 3))) : 24;

  return (
    <svg
      viewBox="0 0 600 260"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      {/* Layer 1: Realistic Sky + Soft Flat Clouds + Sun/Moon */}
      <rect width="600" height="150" fill={pal.sky} />
      <rect y="150" width="600" height="110" fill={pal.horizon} />
      <rect x="64" y="42" width="76" height="14" rx="7" fill={pal.cloud} opacity="0.7" />
      <rect x="240" y="62" width="96" height="12" rx="6" fill={pal.cloud} opacity="0.55" />
      {pal.isNight ? (
        <>
          <circle cx="496" cy="52" r="14" fill="#FFF7E2" />
          <circle cx="502" cy="48" r="11" fill={pal.sky} />
          <circle cx="140" cy="36" r="1.5" fill="#FFF7E2" />
          <circle cx="380" cy="42" r="1.5" fill="#FFF7E2" />
          <circle cx="430" cy="70" r="1.5" fill="#FFF7E2" />
        </>
      ) : (
        <circle cx="492" cy="56" r="18" fill={hourFloat >= 17.5 ? '#FFF3D1' : '#F4A236'} />
      )}

      {/* Layer 2: Far Sahyadri & Sinhagad Ridge */}
      <path
        d="M0 162 L85 118 L185 144 L310 108 L425 142 L535 116 L600 134 L600 260 L0 260 Z"
        fill={pal.farHill}
      />

      {/* Layer 3: Mid Parvati Tekdi + Green Pune Canopy (subtle morpankhi foliage) */}
      <path
        d="M0 186 Q140 152 280 178 T600 172 L600 260 L0 260 Z"
        fill={pal.midHill}
      />
      {/* Parvati Temple silhouette on hill */}
      <polygon points="154,158 144,174 164,174" fill={pal.buildingMain} />

      {/* Overhead OHE Catenary Wire spanning across top of view */}
      <line x1="0" y1="30" x2="600" y2="30" stroke="#5A6368" strokeWidth="1.2" opacity="0.65" />

      {/* Layer 4: Continuous Drifting Architectural Pune Heritage & Elevated OHE Poles */}
      <g
        className={`skyline-drift ${!moving ? 'skyline-paused' : ''}`}
        style={{ '--drift-duration': `${driftSec}s` } as CSSProperties}
      >
        {[0, 600].map((ox) => (
          <g key={ox} transform={`translate(${ox}, 0)`}>
            {theme === 'university' || theme === 'heritage_civic' ? (
              <g>
                {/* SPPU Main Building + Stone Clock Tower */}
                <rect x="34" y="138" width="126" height="76" fill={pal.buildingAccent} />
                <rect x="34" y="134" width="126" height="6" fill="#C84E00" />
                <rect x="83" y="72" width="28" height="142" fill={pal.buildingMain} />
                <polygon points="83,72 97,46 111,72" fill="#E8731A" />
                <circle cx="97" cy="98" r="7" fill={pal.windowLit} />
                {/* Shaniwar Wada Bastions */}
                <rect x="200" y="152" width="92" height="62" fill={pal.buildingMain} />
                <path d="M234 214 V178 Q246 166 258 178 V214 Z" fill="#1F1712" />
                {/* Aga Khan Palace Arches */}
                <rect x="336" y="134" width="114" height="80" fill={pal.buildingAccent} />
                <path d="M372 134 Q393 108 414 134 Z" fill={pal.buildingMain} />
                <rect x="352" y="158" width="16" height="44" rx="8" fill={pal.buildingMain} />
                <rect x="385" y="158" width="16" height="44" rx="8" fill={pal.buildingMain} />
                <rect x="418" y="158" width="16" height="44" rx="8" fill={pal.buildingMain} />
                <rect x="488" y="148" width="76" height="66" fill={pal.buildingMain} />
              </g>
            ) : theme === 'stadium' ? (
              <g>
                <path d="M88 214 Q188 134 288 214 Z" fill={pal.buildingAccent} />
                <rect x="115" y="92" width="6" height="122" fill={pal.buildingMain} />
                <rect x="108" y="88" width="20" height="8" fill={pal.windowLit} />
                <rect x="245" y="92" width="6" height="122" fill={pal.buildingMain} />
                <rect x="238" y="88" width="20" height="8" fill={pal.windowLit} />
                <rect x="345" y="140" width="85" height="74" fill={pal.buildingMain} />
                <rect x="465" y="126" width="95" height="88" fill={pal.buildingAccent} />
              </g>
            ) : (
              <g>
                <rect x="28" y="114" width="48" height="100" fill={pal.buildingMain} />
                <rect x="90" y="92" width="62" height="122" fill={pal.buildingAccent} />
                <rect x="104" y="106" width="34" height="5" fill={pal.windowLit} />
                <rect x="104" y="120" width="34" height="5" fill={pal.windowLit} />
                <rect x="176" y="132" width="54" height="82" fill={pal.buildingMain} />
                <rect x="252" y="100" width="72" height="114" fill={pal.buildingAccent} />
                <rect x="268" y="116" width="40" height="5" fill={pal.windowLit} />
                <rect x="352" y="124" width="60" height="90" fill={pal.buildingMain} />
                <rect x="436" y="108" width="64" height="106" fill={pal.buildingAccent} />
                <rect x="524" y="138" width="52" height="76" fill={pal.buildingMain} />
              </g>
            )}

            {/* Realistic Concrete Elevated Viaduct Parapet + Passing Steel OHE Masts */}
            <rect x="0" y="210" width="600" height="50" fill={pal.viaduct} />
            <rect x="0" y="210" width="600" height="4" fill="#E8731A" />
            {[150, 450].map((px) => (
              <g key={px}>
                <rect x={px} y="24" width="5" height="190" fill="#6D767B" />
                <line x1={px - 14} y1="30" x2={px + 6} y2="30" stroke="#6D767B" strokeWidth="2.5" />
              </g>
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}

function TunnelWindowArt({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg
      viewBox="0 0 600 260"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <rect width="600" height="260" fill="#1C2124" />
      <g
        className={`skyline-drift ${!isPlaying ? 'skyline-paused' : ''}`}
        style={{ '--drift-duration': '8s' } as CSSProperties}
      >
        {[0, 600].map((ox) => (
          <g key={ox} transform={`translate(${ox}, 0)`}>
            {[40, 160, 280, 400, 520].map((x) => (
              <g key={x}>
                <line x1={x} y1="0" x2={x} y2="260" stroke="#363E42" strokeWidth="8" />
                <rect x={x + 28} y="104" width="28" height="8" rx="4" fill="#E8731A" />
              </g>
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}

export function MetroWindow({
  activeSegment,
  speedKmh,
  language,
  t,
  activeCaptionText,
  isClosingLineActive,
  isPlaying,
  voiceUnlocked,
  onUnlockAudio,
  onTogglePlay,
  isMuted,
  onToggleMute,
  captionsEnabled,
  onToggleCaptions,
  largeText,
  onToggleLargeText,
  onNextFact,
  showNextFact,
  cameraOpen,
  onSetCameraOpen,
  onAttachImage,
}: MetroWindowProps) {
  const isTunnel = !activeSegment.elevated;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [camUnavailable, setCamUnavailable] = useState(false);

  useEffect(() => {
    if (!cameraOpen) {
      setCamUnavailable(false);
      return;
    }
    let stream: MediaStream | null = null;
    let cancelled = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamUnavailable(true);
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((tr) => tr.stop());
          return;
        }
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play().catch(() => undefined);
        }
      })
      .catch(() => {
        if (!cancelled) setCamUnavailable(true);
      });
    return () => {
      cancelled = true;
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
    };
  }, [cameraOpen]);

  const handleSnap = () => {
    if (!videoRef.current) return;
    const img = compressVideoFrame(videoRef.current);
    if (img) {
      onAttachImage(img);
      onSetCameraOpen(false);
    }
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const img = await compressImageFile(f);
      onAttachImage(img);
      onSetCameraOpen(false);
    } catch {
      // Ignore invalid image
    } finally {
      e.target.value = '';
    }
  };

  // Suppress unused warning on language if needed for aria
  void language;

  return (
    <section
      aria-label="Metro Window"
      className="overflow-hidden rounded-[12px] border border-[var(--border-warm)] bg-white"
    >
      <PaithaniBorder />

      {/* Realistic Pune Metro Coach Window Trim (Ivory interior molding + dark rubber seal + orange handrail accents) */}
      <div className="relative flex items-stretch gap-1.5 bg-[#F2E6DA] px-2 pt-2.5 pb-1.5">
        <div
          className="hidden w-3 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-warm)] bg-white sm:flex"
          aria-hidden="true"
        >
          <span className="h-28 w-1 rounded-full bg-[var(--kesari)]" />
        </div>

        <div className="relative flex-1">
          {/* Camera Toggle at Top-Right */}
          <button
            type="button"
            onClick={() => onSetCameraOpen(!cameraOpen)}
            aria-expanded={cameraOpen}
            className="absolute right-2.5 top-2.5 z-20 inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--border-warm)] bg-white/95 px-3 text-xs font-bold text-[#1F1712]"
          >
            <Camera className="h-4 w-4 text-[var(--kesari-deep)]" aria-hidden="true" />
            <span>{cameraOpen ? t.closeLabel : t.cameraLabel}</span>
          </button>

          {/* Arch-shaped Glass Container with dark realistic window gasket */}
          <div
            className="relative h-[220px] w-full overflow-hidden border-[4px] border-[#2A221D] bg-[#CBE3F2]"
            style={{
              borderTopLeftRadius: '116px 52px',
              borderTopRightRadius: '116px 52px',
              borderBottomLeftRadius: '12px',
              borderBottomRightRadius: '12px',
            }}
          >
            {/* Subtle Peshwai Arch Cusps in Ivory & Bhagwa */}
            <svg
              viewBox="0 0 400 32"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-6 w-full"
              aria-hidden="true"
            >
              <path
                d="M0 0 H400 V10 Q350 28 300 10 Q250 28 200 10 Q150 28 100 10 Q50 28 0 10 Z"
                fill="#2A221D"
              />
              <path
                d="M0 10 Q50 28 100 10 Q150 28 200 10 Q250 28 300 10 Q350 28 400 10"
                fill="none"
                stroke="#E8731A"
                strokeWidth="2"
              />
            </svg>

            {cameraOpen ? (
              <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#2A221D] p-4">
                {!camUnavailable ? (
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-center">
                    <p className="max-w-xs text-xs font-medium text-white">
                      {t.cameraBlockedMsg}
                    </p>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[var(--kesari-deep)] px-4 text-sm font-bold text-white"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>{t.uploadPhoto}</span>
                    </button>
                  </div>
                )}

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFile}
                  className="hidden"
                />

                <div className="absolute bottom-3 left-3 flex gap-2">
                  {!camUnavailable && (
                    <>
                      <button
                        type="button"
                        onClick={handleSnap}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[var(--kesari-deep)] px-4 text-xs font-bold text-white"
                      >
                        <Camera className="h-4 w-4" aria-hidden="true" />
                        <span>{t.snapFrame}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--border-warm)] bg-white px-3 text-xs font-bold text-[#1F1712]"
                      >
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        <span>{t.uploadPhoto}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : isTunnel ? (
              <div className="relative h-full w-full">
                <TunnelWindowArt isPlaying={isPlaying} />
                <div className="absolute inset-x-4 bottom-4 rounded-[10px] border border-[var(--kesari)] bg-white/95 px-3 py-2 text-center text-sm font-bold text-[#1F1712]">
                  {t.undergroundMsg}
                </div>
              </div>
            ) : (
              <ArchSkylineArt
                theme={activeSegment.skylineTheme}
                speedKmh={speedKmh}
                isPlaying={isPlaying}
              />
            )}
          </div>
        </div>

        <div
          className="hidden w-3 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-warm)] bg-white sm:flex"
          aria-hidden="true"
        >
          <span className="h-28 w-1 rounded-full bg-[var(--kesari)]" />
        </div>
      </div>

      {/* SOLID Bright White Caption Panel at 22px minimum, high ink contrast */}
      {captionsEnabled && (
        <div className="border-t border-[var(--border-warm)] bg-white px-4 py-3.5">
          {isClosingLineActive && (
            <span className="mb-1.5 inline-block rounded-[6px] bg-[var(--kesari-deep)] px-2.5 py-0.5 text-xs font-bold text-white">
              {t.approaching}
            </span>
          )}
          <p
            aria-live="polite"
            className={`font-medium leading-[1.6] text-[#1F1712] ${
              largeText ? 'text-[26px]' : 'text-[22px]'
            }`}
          >
            {activeCaptionText}
          </p>
        </div>
      )}

      {/* Flat 44px Simple Playback & Accessibility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--border-warm)] bg-[var(--bg-app)] px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (!voiceUnlocked) {
                onUnlockAudio();
              }
              onTogglePlay();
            }}
            aria-label={!voiceUnlocked ? t.startWithSound : isPlaying ? t.pause : t.play}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[var(--kesari-deep)] px-3 text-xs font-bold text-white whitespace-nowrap"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {!voiceUnlocked ? t.startWithSound : isPlaying ? t.pause : t.play}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={!isMuted}
            aria-label={isMuted ? t.unmute : t.mute}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[10px] border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold text-[#1F1712]"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-[#5F5248]" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-[var(--kesari-deep)]" aria-hidden="true" />
            )}
            <span className="hidden min-[360px]:inline">{isMuted ? t.mute : t.unmute}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCaptions}
            aria-pressed={captionsEnabled}
            aria-label={captionsEnabled ? t.captionsOn : t.captionsOff}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[10px] border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold text-[#1F1712]"
          >
            {captionsEnabled ? (
              <Captions className="h-4 w-4 text-[var(--kesari-deep)]" aria-hidden="true" />
            ) : (
              <CaptionsOff className="h-4 w-4 text-[#5F5248]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLargeText}
            aria-pressed={largeText}
            aria-label={t.largeText}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border px-2.5 text-xs font-bold ${
              largeText
                ? 'border-[var(--kesari)] bg-[var(--kesari-deep)] text-white'
                : 'border-[var(--border-warm)] bg-white text-[#1F1712]'
            }`}
          >
            <Type className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {showNextFact && (
          <button
            type="button"
            onClick={onNextFact}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--kesari)] bg-white px-3 text-xs font-bold text-[var(--kesari-deep)] whitespace-nowrap"
          >
            <span>{t.nextFact}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
