import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PACK_MAP } from '../data';
import type {
  BudgetBreakdown,
  CommuterMode,
  Direction,
  FallbackLevel,
  GroundingSource,
  Language,
  LiveNarrateResult,
  MetroSegment,
  MetroStation,
  SegmentPack,
  ServerCapabilities,
} from '../data/types';
import { getCapabilities, getHealth, postNarrate, postTts } from '../lib/api';

export interface ActiveFactView {
  id: string;
  text: string;
  eraTag: 'then' | 'now' | 'both';
  thenText: string;
  nowText: string;
  sourceTitle: string;
  sourceUrl: string;
  verified: boolean;
  isLive: boolean;
}

export interface NarrationAudioState {
  healthOk: boolean;
  capabilities: ServerCapabilities | null;
  fallbackLevel: FallbackLevel;
  items: ActiveFactView[];
  activeIndex: number;
  activeItem: ActiveFactView | undefined;
  isClosingLineActive: boolean;
  activeCaptionText: string;
  groundingSources: GroundingSource[];
  budgetBreakdown: BudgetBreakdown | null;
  modelUsed: string | null;
  ttsModelUsed: string | null;
  lastNarrateLatencyMs: number | null;
  lastTtsLatencyMs: number | null;
  observedWps: Record<Language, number>;
  isPlaying: boolean;
  setIsPlaying: React.Dispatch<React.SetStateAction<boolean>>;
  isMuted: boolean;
  setIsMuted: React.Dispatch<React.SetStateAction<boolean>>;
  voiceUnlocked: boolean;
  unlockAudio: () => void;
  advanceFact: () => void;
  selectFactIndex: (idx: number) => void;
  speakText: (text: string) => Promise<void>;
  pack: SegmentPack | undefined;
}

interface UseNarrationAudioOptions {
  activeSegment: MetroSegment;
  fromStation: MetroStation;
  toStation: MetroStation;
  passthroughStations: MetroStation[];
  direction: Direction;
  language: Language;
  commuterMode: CommuterMode;
  etaSeconds: number;
  coords: { lat: number; lng: number } | null;
  demoSpeed: 0 | 1 | 4;
  activeOnTrain: boolean;
}

const DEFAULT_WPS: Record<Language, number> = { en: 2.5, hi: 2.2, mr: 2.1 };
const CLOSING_RESERVE_S = 7;

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function useNarrationAudio({
  activeSegment,
  fromStation,
  toStation,
  passthroughStations,
  direction,
  language,
  commuterMode,
  etaSeconds,
  coords,
  demoSpeed,
  activeOnTrain,
}: UseNarrationAudioOptions): NarrationAudioState {
  const pack = PACK_MAP[activeSegment.packId];

  const [healthOk, setHealthOk] = useState<boolean>(false);
  const [capabilities, setCapabilities] = useState<ServerCapabilities | null>(null);
  const [liveResult, setLiveResult] = useState<LiveNarrateResult | null>(null);
  const [extraLiveItems, setExtraLiveItems] = useState<ActiveFactView[]>([]);
  const [isLoadingLive, setIsLoadingLive] = useState<boolean>(false);
  const [ttsFailed, setTtsFailed] = useState<boolean>(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [voiceUnlocked, setVoiceUnlocked] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [overrunGuarded, setOverrunGuarded] = useState<boolean>(false);

  const [ttsModelUsed, setTtsModelUsed] = useState<string | null>(null);
  const [lastTtsLatencyMs, setLastTtsLatencyMs] = useState<number | null>(null);
  const [observedWps, setObservedWps] = useState<Record<Language, number>>(DEFAULT_WPS);

  const blobCacheRef = useRef<Map<string, string>>(new Map());
  const inFlightTtsRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recentIdsRef = useRef<string[]>([]);
  const etaRef = useRef<number>(etaSeconds);
  const closingPlayedSegRef = useRef<string | null>(null);
  const midHopRequestedRef = useRef<boolean>(false);
  const customLockRef = useRef<boolean>(false);

  etaRef.current = etaSeconds;

  const getAudioEl = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = 'auto';
    }
    return audioRef.current;
  }, []);

  const unlockAudio = useCallback(() => {
    setVoiceUnlocked(true);
    const el = getAudioEl();
    if (!el) return;
    try {
      if (!el.src) {
        el.src =
          'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      }
      const p = el.play();
      if (p) {
        p.then(() => {
          el.pause();
          el.currentTime = 0;
        }).catch(() => undefined);
      }
    } catch {
      // Ignore
    }
  }, [getAudioEl]);

  // Poll /api/health every 20s and probe /api/capabilities
  useEffect(() => {
    let active = true;
    const poll = async () => {
      const [h, cap] = await Promise.all([getHealth(), getCapabilities()]);
      if (!active) return;
      setHealthOk(Boolean(h?.ok));
      if (cap?.ok) setCapabilities(cap);
    };
    void poll();
    const timer = window.setInterval(poll, 20000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const serverHasGemini = Boolean(healthOk && capabilities?.liveGemini);

  const offlineItems = useMemo<ActiveFactView[]>(() => {
    if (!pack) return [];
    const verified = pack.facts.filter((f) => f.verified);
    const list = verified.length > 0 ? verified : pack.facts;
    return list.map((f) => ({
      id: f.id,
      text: f.text[language] ?? f.text.en,
      eraTag: f.eraTag,
      thenText: f.thenText[language] ?? f.thenText.en,
      nowText: f.nowText[language] ?? f.nowText.en,
      sourceTitle: f.sourceTitle,
      sourceUrl: f.sourceUrl,
      verified: f.verified,
      isLive: false,
    }));
  }, [pack, language]);

  const offlineClosingLine = useMemo(() => {
    if (!pack) return `Approaching ${toStation.name[language]}`;
    if (direction === 'outbound' && pack.outboundClosingLine) {
      return pack.outboundClosingLine[language];
    }
    return pack.closingLine[language];
  }, [pack, direction, language, toStation]);

  const items = useMemo<ActiveFactView[]>(() => {
    if (liveResult && liveResult.sentences.length > 0) {
      const liveViews: ActiveFactView[] = liveResult.sentences.map((s) => ({
        id: s.factId,
        text: s.text,
        eraTag: s.eraTag,
        thenText: s.thenSummary,
        nowText: s.nowSummary,
        sourceTitle: s.sourceTitle,
        sourceUrl: s.sourceUrl,
        verified: s.verified,
        isLive: true,
      }));
      return [...liveViews, ...extraLiveItems];
    }
    return offlineItems;
  }, [liveResult, extraLiveItems, offlineItems]);

  const activeItem = items[activeIndex % Math.max(1, items.length)];
  const activeClosingLine = liveResult?.closingLine || offlineClosingLine;

  const fallbackLevel: FallbackLevel = useMemo(() => {
    if (liveResult && liveResult.sentences.length > 0) {
      return !isMuted && voiceUnlocked && !ttsFailed ? 1 : 2;
    }
    return offlineItems.length > 0 ? 3 : 4;
  }, [liveResult, isMuted, voiceUnlocked, ttsFailed, offlineItems.length]);

  const closingTrigger = fallbackLevel <= 2 ? CLOSING_RESERVE_S : 10;
  const isClosingLineActive =
    (etaSeconds <= closingTrigger || overrunGuarded) && Boolean(activeClosingLine);
  const activeCaptionText = isClosingLineActive ? activeClosingLine : activeItem?.text ?? '';

  const groundingSources = useMemo<GroundingSource[]>(() => {
    if (liveResult?.groundingSources?.length) return liveResult.groundingSources;
    return (pack?.facts ?? []).map((f) => ({
      title: f.sourceTitle,
      uri: f.sourceUrl,
      kind: 'pack' as const,
      placeId: f.placeId,
    }));
  }, [liveResult, pack]);

  const fetchTtsCached = useCallback(
    async (text: string, lang: Language): Promise<string | null> => {
      const clean = text.trim();
      if (!clean || !serverHasGemini) return null;
      const key = `${lang}::${clean}`;
      const hit = blobCacheRef.current.get(key);
      if (hit) return hit;

      const inflight = inFlightTtsRef.current.get(key);
      if (inflight) return inflight;

      const promise = (async () => {
        const res = await postTts(clean, lang);
        if (!res) return null;
        if (res.modelUsed) setTtsModelUsed(res.modelUsed);
        if (res.latencyMs !== null) setLastTtsLatencyMs(res.latencyMs);
        blobCacheRef.current.set(key, res.blobUrl);
        setTtsFailed(false);
        return res.blobUrl;
      })().finally(() => {
        inFlightTtsRef.current.delete(key);
      });

      inFlightTtsRef.current.set(key, promise);
      return promise;
    },
    [serverHasGemini]
  );

  const requestNarrateBatch = useCallback(
    async (signal: AbortSignal, isFollowup: boolean) => {
      if (!serverHasGemini) return;
      setIsLoadingLive(true);
      const result = await postNarrate(
        {
          segmentId: activeSegment.id,
          fromStation: fromStation?.name[language] ?? activeSegment.fromStationId,
          toStation: toStation?.name[language] ?? activeSegment.toStationId,
          passThroughLandmarks: passthroughStations.map((s) => s.name[language]),
          direction,
          language,
          etaSeconds: etaRef.current,
          lat: coords?.lat ?? null,
          lng: coords?.lng ?? null,
          commuterMode,
          recentFactIds: recentIdsRef.current.slice(-20),
          factPack: pack,
          observedWps: observedWps[language],
        },
        signal
      );

      if (signal.aborted) return;
      setIsLoadingLive(false);

      if (!result) {
        if (!isFollowup) setLiveResult(null);
        return;
      }

      if (isFollowup) {
        const nextViews: ActiveFactView[] = result.sentences.map((s) => ({
          id: s.factId,
          text: s.text,
          eraTag: s.eraTag,
          thenText: s.thenSummary,
          nowText: s.nowSummary,
          sourceTitle: s.sourceTitle,
          sourceUrl: s.sourceUrl,
          verified: s.verified,
          isLive: true,
        }));
        setExtraLiveItems((prev) => [...prev, ...nextViews]);
      } else {
        setLiveResult(result);
        setExtraLiveItems([]);
        setTtsFailed(false);
        if (result.closingLine && !isMuted && voiceUnlocked) {
          void fetchTtsCached(result.closingLine, language);
        }
      }
    },
    [
      serverHasGemini,
      activeSegment.id,
      activeSegment.fromStationId,
      activeSegment.toStationId,
      fromStation,
      toStation,
      passthroughStations,
      direction,
      language,
      coords,
      commuterMode,
      pack,
      observedWps,
      isMuted,
      voiceUnlocked,
      fetchTtsCached,
    ]
  );

  // Segment start: prefetch closingLine TTS + request /api/narrate
  useEffect(() => {
    const controller = new AbortController();
    setActiveIndex(0);
    setLiveResult(null);
    setExtraLiveItems([]);
    setOverrunGuarded(false);
    closingPlayedSegRef.current = null;
    midHopRequestedRef.current = false;

    const el = audioRef.current;
    if (el && !customLockRef.current) {
      el.pause();
      el.currentTime = 0;
    }

    if (serverHasGemini && !isMuted && voiceUnlocked && offlineClosingLine) {
      void fetchTtsCached(offlineClosingLine, language);
    }

    if (serverHasGemini && activeOnTrain && etaRef.current > 10) {
      void requestNarrateBatch(controller.signal, false);
    }

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSegment.id, language, commuterMode, serverHasGemini, activeOnTrain]);

  useEffect(() => {
    if (!activeItem?.id) return;
    if (!recentIdsRef.current.includes(activeItem.id)) {
      recentIdsRef.current = [...recentIdsRef.current.slice(-19), activeItem.id];
    }
  }, [activeItem?.id]);

  useEffect(() => {
    return () => {
      for (const u of blobCacheRef.current.values()) URL.revokeObjectURL(u);
      blobCacheRef.current.clear();
    };
  }, []);

  const calibrateWps = useCallback((text: string, durationSec: number, lang: Language) => {
    const words = countWords(text);
    if (!Number.isFinite(durationSec) || durationSec <= 0.4 || words < 2) return;
    const measured = Math.max(1.2, Math.min(4.5, words / durationSec));
    setObservedWps((prev) => ({
      ...prev,
      [lang]: Number((prev[lang] * 0.6 + measured * 0.4).toFixed(2)),
    }));
  }, []);

  const speakText = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      unlockAudio();
      const el = getAudioEl();
      if (serverHasGemini && el) {
        customLockRef.current = true;
        const url = await fetchTtsCached(clean, language);
        if (url) {
          try {
            el.pause();
            el.src = url;
            el.onended = () => {
              customLockRef.current = false;
            };
            await el.play();
            return;
          } catch {
            customLockRef.current = false;
          }
        }
        customLockRef.current = false;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(clean);
          u.lang = language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
          window.speechSynthesis.speak(u);
        } catch {
          // Ignore
        }
      }
    },
    [unlockAudio, getAudioEl, serverHasGemini, fetchTtsCached, language]
  );

  // Pipelined Gemini TTS + 7s overrun guard + 8s mid-hop rebatch
  useEffect(() => {
    if (customLockRef.current) return;
    const el = getAudioEl();
    if (!activeOnTrain || !isPlaying || isMuted) {
      if (el) el.pause();
      return;
    }

    if (serverHasGemini && isLoadingLive && !liveResult && !isClosingLineActive) {
      return;
    }

    const useGeminiAudio = serverHasGemini && voiceUnlocked && !ttsFailed && el;
    if (!useGeminiAudio) return;

    let cancelled = false;
    let rebatchTimer: number | undefined;

    const runTurn = async () => {
      if (isClosingLineActive) {
        if (closingPlayedSegRef.current === activeSegment.id || !activeClosingLine) return;
        const url = await fetchTtsCached(activeClosingLine, language);
        if (cancelled) return;
        if (!url) {
          setTtsFailed(true);
          return;
        }
        closingPlayedSegRef.current = activeSegment.id;
        el.src = url;
        el.onloadedmetadata = () => calibrateWps(activeClosingLine, el.duration, language);
        el.onended = null;
        await el.play().catch(() => undefined);
        return;
      }

      if (!activeItem?.text) return;

      const next = items[(activeIndex + 1) % Math.max(1, items.length)];
      if (next && items.length > 1) {
        void fetchTtsCached(next.text, language);
      }

      const url = await fetchTtsCached(activeItem.text, language);
      if (cancelled) return;
      if (!url) {
        setTtsFailed(true);
        return;
      }

      el.src = url;
      await new Promise<void>((resolve) => {
        if (el.readyState >= 1 && Number.isFinite(el.duration) && el.duration > 0) {
          resolve();
        } else {
          el.addEventListener('loadedmetadata', () => resolve(), { once: true });
          el.addEventListener('error', () => resolve(), { once: true });
        }
      });
      if (cancelled) return;

      const dur = Number.isFinite(el.duration) ? el.duration : 0;
      if (dur > 0) {
        calibrateWps(activeItem.text, dur, language);
        if (etaRef.current - dur < CLOSING_RESERVE_S) {
          setOverrunGuarded(true);
          return;
        }
        if (
          activeIndex >= items.length - 1 &&
          etaRef.current > 18 &&
          !midHopRequestedRef.current
        ) {
          rebatchTimer = window.setTimeout(() => {
            if (!cancelled && etaRef.current > 18 && !midHopRequestedRef.current) {
              midHopRequestedRef.current = true;
              const ctrl = new AbortController();
              void requestNarrateBatch(ctrl.signal, true);
            }
          }, Math.max(400, (dur - 8) * 1000));
        }
      }

      el.onended = () => {
        if (cancelled) return;
        if (items.length > 1) setActiveIndex((i) => (i + 1) % items.length);
      };
      await el.play().catch(() => undefined);
    };

    void runTurn();

    return () => {
      cancelled = true;
      if (rebatchTimer) window.clearTimeout(rebatchTimer);
      el.onended = null;
    };
  }, [
    activeOnTrain,
    isPlaying,
    isMuted,
    serverHasGemini,
    voiceUnlocked,
    ttsFailed,
    isLoadingLive,
    liveResult,
    isClosingLineActive,
    activeSegment.id,
    activeClosingLine,
    activeItem?.text,
    activeIndex,
    items,
    language,
    getAudioEl,
    fetchTtsCached,
    calibrateWps,
    requestNarrateBatch,
  ]);

  // Text caption pacing timer for Tier 2/3/muted fallback: max(4, ceil(words/3))s
  useEffect(() => {
    const usingGeminiAudio =
      activeOnTrain && serverHasGemini && voiceUnlocked && !isMuted && !ttsFailed;
    if (!activeOnTrain || !isPlaying || isClosingLineActive || items.length <= 1 || usingGeminiAudio) {
      return;
    }

    const words = countWords(activeItem?.text ?? '');
    const baseSec = Math.max(4, Math.ceil(words / 3));
    const sec = demoSpeed === 4 ? Math.max(2.5, baseSec / 2) : baseSec;

    const timer = window.setTimeout(() => {
      setActiveIndex((i) => (i + 1) % items.length);
    }, sec * 1000);

    return () => window.clearTimeout(timer);
  }, [
    activeOnTrain,
    serverHasGemini,
    voiceUnlocked,
    isMuted,
    ttsFailed,
    isPlaying,
    isClosingLineActive,
    items.length,
    activeItem?.text,
    demoSpeed,
  ]);

  const advanceFact = useCallback(() => {
    if (items.length > 1) setActiveIndex((i) => (i + 1) % items.length);
  }, [items.length]);

  const selectFactIndex = useCallback(
    (idx: number) => {
      if (items.length === 0) return;
      setActiveIndex(Math.max(0, Math.min(items.length - 1, idx)));
    },
    [items.length]
  );

  return {
    healthOk,
    capabilities,
    fallbackLevel,
    items,
    activeIndex: activeIndex % Math.max(1, items.length),
    activeItem,
    isClosingLineActive,
    activeCaptionText,
    groundingSources,
    budgetBreakdown: liveResult?.budgetBreakdown ?? null,
    modelUsed: liveResult?.modelUsed ?? capabilities?.model ?? null,
    ttsModelUsed,
    lastNarrateLatencyMs: liveResult?.latencyMs ?? null,
    lastTtsLatencyMs,
    observedWps,
    isPlaying,
    setIsPlaying,
    isMuted,
    setIsMuted,
    voiceUnlocked,
    unlockAudio,
    advanceFact,
    selectFactIndex,
    speakText,
    pack,
  };
}
