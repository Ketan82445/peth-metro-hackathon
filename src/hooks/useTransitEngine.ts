import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSegmentsForRide, STATION_MAP } from '../data';
import type {
  Direction,
  JourneyMode,
  LineId,
  MetroSegment,
  MetroStation,
  ObservedTimingsMap,
} from '../data/types';
import { haversineMeters, snapToRouteSegments } from '../utils/geo';

const STORAGE_KEY = 'peth_observed_timings';
const STATION_PROXIMITY_M = 120;
const GPS_STALE_MS = 15000;

function readObservedTimings(): ObservedTimingsMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as ObservedTimingsMap) : {};
  } catch {
    return {};
  }
}

function writeObservedTimings(data: ObservedTimingsMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage write restrictions
  }
}

export type GpsStatus = 'searching' | 'locked' | 'stale' | 'denied' | 'unavailable';
export type EtaSourceKind = 'gps' | 'timetable';

export interface TransitEngineState {
  segments: MetroSegment[];
  activeSegment: MetroSegment;
  segmentIndex: number;
  segmentProgress: number; // 0..1
  overallProgress: number; // 0..1
  currentStation: MetroStation;
  nextStation: MetroStation;
  passthroughStations: MetroStation[];
  snappedStation: MetroStation;
  etaSeconds: number;
  effectiveHopSeconds: number;
  etaSource: EtaSourceKind;
  remainingDistanceMeters: number;
  speedKmh: number;
  coords: { lat: number; lng: number } | null;
  gpsStatus: GpsStatus;
  demoSpeed: 0 | 1 | 4; // 0 = GPS/manual, 1 = 1x demo, 4 = 4x demo
  setDemoSpeed: (speed: 0 | 1 | 4) => void;
  isSimPlaying: boolean;
  setIsSimPlaying: React.Dispatch<React.SetStateAction<boolean>>;
  journeyMode: JourneyMode;
  autoDetectMode: boolean;
  setAutoDetectMode: (auto: boolean) => void;
  selectJourneyMode: (m: JourneyMode) => void;
  markBoarded: () => void;
  markGotOff: () => void;
  jumpToStation: (stationId: string) => void;
  loggedHopsCount: number;
  resetObservedTimings: () => void;
  totalEtaToDestination: (destId: string | null) => {
    stopsRemaining: number;
    secondsRemaining: number;
    reachedDestination: boolean;
  };
}

interface UseTransitEngineOptions {
  lineId: LineId;
  direction: Direction;
  destinationId: string | null;
  gpsEnabled: boolean;
}

export function useTransitEngine({
  lineId,
  direction,
  destinationId,
  gpsEnabled,
}: UseTransitEngineOptions): TransitEngineState {
  const segments = useMemo(() => getSegmentsForRide(lineId, direction), [lineId, direction]);

  const [observedTimings, setObservedTimings] = useState<ObservedTimingsMap>(() =>
    readObservedTimings()
  );
  const lastVisitRef = useRef<{ stationId: string; ts: number } | null>(null);

  useEffect(() => {
    writeObservedTimings(observedTimings);
  }, [observedTimings]);

  const recordStationPass = useCallback(
    (stationId: string, rideSegs: MetroSegment[]) => {
      const now = Date.now();
      const prev = lastVisitRef.current;
      if (!prev) {
        lastVisitRef.current = { stationId, ts: now };
        return;
      }
      if (prev.stationId === stationId) {
        lastVisitRef.current = { stationId, ts: now };
        return;
      }
      const hop = rideSegs.find(
        (s) => s.fromStationId === prev.stationId && s.toStationId === stationId
      );
      const elapsedSec = Math.round((now - prev.ts) / 1000);
      lastVisitRef.current = { stationId, ts: now };
      if (!hop || elapsedSec < 20 || elapsedSec > 900) return;

      setObservedTimings((curr) => {
        const existing = curr[hop.packId];
        const samples = existing ? [...existing.samples.slice(-9), elapsedSec] : [elapsedSec];
        const avg = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
        return {
          ...curr,
          [hop.packId]: { samples, averageSeconds: avg, lastUpdated: now },
        };
      });
    },
    []
  );

  const resetObservedTimings = useCallback(() => {
    lastVisitRef.current = null;
    setObservedTimings({});
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  // Demo Ride defaults to 1x playing on indoor launch unless GPS locks nearby
  const [demoSpeed, setDemoSpeed] = useState<0 | 1 | 4>(1);
  const [isSimPlaying, setIsSimPlaying] = useState<boolean>(true);
  const [cursor, setCursor] = useState<{ idx: number; progress: number }>({
    idx: 0,
    progress: 0.1,
  });

  const [gpsStatus, setGpsStatus] = useState<GpsStatus>(() =>
    typeof navigator !== 'undefined' && 'geolocation' in navigator ? 'searching' : 'unavailable'
  );
  const [liveGpsCoords, setLiveGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [smoothedSpeedMps, setSmoothedSpeedMps] = useState<number>(0);
  const [nearestStationInfo, setNearestStationInfo] = useState<{
    id: string;
    distM: number;
  } | null>(null);
  const [gpsIsStale, setGpsIsStale] = useState<boolean>(false);

  const prevFixRef = useRef<{ lat: number; lng: number; ts: number } | null>(null);
  const lastFixMsRef = useRef<number>(0);
  const autoSwitchedToGpsRef = useRef<boolean>(false);

  // Journey mode state machine
  const [journeyMode, setJourneyMode] = useState<JourneyMode>('in-train');
  const [autoDetectMode, setAutoDetectMode] = useState<boolean>(true);

  useEffect(() => {
    setCursor({ idx: 0, progress: 0.08 });
    if (demoSpeed !== 0) setIsSimPlaying(true);
  }, [lineId, direction, demoSpeed]);

  const getEffectiveHopSeconds = useCallback(
    (seg: MetroSegment): number => {
      const obs = observedTimings[seg.packId];
      if (obs && obs.averageSeconds > 0) return obs.averageSeconds;
      return seg.scheduledSeconds;
    },
    [observedTimings]
  );

  // 15s GPS staleness monitor
  useEffect(() => {
    if (!gpsEnabled || gpsStatus !== 'locked') return;
    const timer = window.setInterval(() => {
      if (lastFixMsRef.current > 0 && Date.now() - lastFixMsRef.current > GPS_STALE_MS) {
        setGpsIsStale(true);
        setGpsStatus('stale');
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [gpsEnabled, gpsStatus]);

  // watchPosition (deferred while opening intro runs)
  useEffect(() => {
    if (!gpsEnabled) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsStatus('unavailable');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, speed } = pos.coords;
        const now = pos.timestamp || Date.now();
        lastFixMsRef.current = Date.now();
        setGpsIsStale(false);
        setGpsStatus('locked');
        setLiveGpsCoords({ lat: latitude, lng: longitude });

        let instantSpeed =
          typeof speed === 'number' && !Number.isNaN(speed) && speed >= 0 ? speed : 0;
        const prev = prevFixRef.current;
        if (instantSpeed === 0 && prev && now > prev.ts) {
          const dt = (now - prev.ts) / 1000;
          if (dt >= 1) {
            const moved = haversineMeters(prev.lat, prev.lng, latitude, longitude);
            if (moved > 8) instantSpeed = moved / dt;
          }
        }
        prevFixRef.current = { lat: latitude, lng: longitude, ts: now };
        setSmoothedSpeedMps((old) => (old === 0 ? instantSpeed : old * 0.65 + instantSpeed * 0.35));

        const snapped = snapToRouteSegments(latitude, longitude, segments, STATION_MAP);
        if (snapped) {
          setNearestStationInfo({
            id: snapped.nearestStationId,
            distM: snapped.nearestStationDistanceMeters,
          });
          if (snapped.nearestStationDistanceMeters <= STATION_PROXIMITY_M) {
            recordStationPass(snapped.nearestStationId, segments);
          }

          if (demoSpeed === 0 || (!autoSwitchedToGpsRef.current && snapped.distanceToCorridorMeters < 2500)) {
            if (!autoSwitchedToGpsRef.current && snapped.distanceToCorridorMeters < 2500) {
              autoSwitchedToGpsRef.current = true;
              setDemoSpeed(0);
            }
            setCursor({ idx: snapped.segmentIndex, progress: snapped.progress });
          }
        }
      },
      (err) => {
        setGpsStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [gpsEnabled, segments, demoSpeed, recordStationPass]);

  const activeSeg = segments[Math.min(cursor.idx, segments.length - 1)] ?? segments[0];

  // Ticker for Demo Simulator (1x / 4x) or Underground / Stale-GPS Timetable Fallback
  useEffect(() => {
    const isDemoActive = demoSpeed !== 0 && isSimPlaying;
    const isTimetableFallback =
      demoSpeed === 0 && (!activeSeg.elevated || gpsIsStale) && isSimPlaying;
    if (!isDemoActive && !isTimetableFallback) return;

    const rate = demoSpeed !== 0 ? demoSpeed : 1;
    const tickMs = 250;
    const timer = window.setInterval(() => {
      setCursor((prev) => {
        const seg = segments[prev.idx];
        if (!seg) return prev;
        const hopSec = getEffectiveHopSeconds(seg);
        const nextProg = prev.progress + ((tickMs / 1000) * rate) / Math.max(10, hopSec);
        if (nextProg >= 1) {
          if (prev.idx < segments.length - 1) {
            return { idx: prev.idx + 1, progress: nextProg - 1 };
          }
          return { idx: prev.idx, progress: 1 };
        }
        return { idx: prev.idx, progress: nextProg };
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [demoSpeed, isSimPlaying, activeSeg.elevated, gpsIsStale, segments, getEffectiveHopSeconds]);

  useEffect(() => {
    if (demoSpeed !== 0 && isSimPlaying && cursor.idx === segments.length - 1 && cursor.progress >= 1) {
      setIsSimPlaying(false);
    }
  }, [demoSpeed, isSimPlaying, cursor, segments.length]);

  const effectiveHopSeconds = getEffectiveHopSeconds(activeSeg);
  const remainingDistanceMeters = Math.round((1 - cursor.progress) * activeSeg.distanceMeters);

  const canUseGpsEta =
    demoSpeed === 0 &&
    gpsStatus === 'locked' &&
    !gpsIsStale &&
    activeSeg.elevated &&
    smoothedSpeedMps >= 1.5;

  const etaSource: EtaSourceKind = canUseGpsEta ? 'gps' : 'timetable';
  const etaSeconds = canUseGpsEta
    ? Math.max(0, Math.round(remainingDistanceMeters / smoothedSpeedMps))
    : Math.max(0, Math.round((1 - cursor.progress) * effectiveHopSeconds));

  const speedKmh =
    demoSpeed !== 0
      ? isSimPlaying
        ? Math.round((activeSeg.distanceMeters / Math.max(1, effectiveHopSeconds)) * 3.6 * demoSpeed)
        : 0
      : Math.round(smoothedSpeedMps * 3.6);

  const currentStation = STATION_MAP[activeSeg.fromStationId];
  const nextStation = STATION_MAP[activeSeg.toStationId];
  const snappedStation = cursor.progress >= 0.98 ? nextStation : currentStation;

  const passthroughStations = activeSeg.passthroughStationIds
    .map((id) => STATION_MAP[id])
    .filter((s): s is MetroStation => Boolean(s));

  const overallProgress =
    segments.length > 0 ? (cursor.idx + cursor.progress) / segments.length : 0;

  const coords = useMemo(() => {
    if (demoSpeed === 0 && gpsStatus === 'locked' && !gpsIsStale && activeSeg.elevated && liveGpsCoords) {
      return liveGpsCoords;
    }
    if (currentStation && nextStation) {
      return {
        lat: currentStation.lat + (nextStation.lat - currentStation.lat) * cursor.progress,
        lng: currentStation.lng + (nextStation.lng - currentStation.lng) * cursor.progress,
      };
    }
    return null;
  }, [demoSpeed, gpsStatus, gpsIsStale, activeSeg.elevated, liveGpsCoords, currentStation, nextStation, cursor.progress]);

  const totalEtaToDestination = useCallback(
    (destId: string | null) => {
      if (segments.length === 0) {
        return { stopsRemaining: 0, secondsRemaining: 0, reachedDestination: false };
      }
      const destIdx = destId ? segments.findIndex((s) => s.toStationId === destId) : segments.length - 1;
      if (destId && destIdx === -1) {
        const isAtOrigin = segments[0]?.fromStationId === destId;
        return {
          stopsRemaining: 0,
          secondsRemaining: 0,
          reachedDestination: isAtOrigin && cursor.idx === 0 && cursor.progress < 0.1,
        };
      }
      if (destIdx < cursor.idx || (destIdx === cursor.idx && cursor.progress >= 0.99)) {
        return { stopsRemaining: 0, secondsRemaining: 0, reachedDestination: true };
      }
      let totalSec = etaSeconds;
      for (let i = cursor.idx + 1; i <= destIdx; i++) {
        totalSec += getEffectiveHopSeconds(segments[i]);
      }
      return {
        stopsRemaining: destIdx - cursor.idx + 1,
        secondsRemaining: Math.max(0, totalSec),
        reachedDestination: false,
      };
    },
    [segments, cursor.idx, cursor.progress, etaSeconds, getEffectiveHopSeconds]
  );

  // Automatic 3-mode Journey State Machine
  useEffect(() => {
    if (!autoDetectMode) return;
    const destStation = destinationId ? STATION_MAP[destinationId] : null;
    const destSummary = totalEtaToDestination(destinationId);

    if (demoSpeed === 0 && gpsStatus === 'locked' && !gpsIsStale) {
      if (destStation && coords && smoothedSpeedMps < 2.2) {
        const d = haversineMeters(coords.lat, coords.lng, destStation.lat, destStation.lng);
        if (d <= 150) {
          setJourneyMode('exit');
          return;
        }
      }
      if (smoothedSpeedMps >= 6) {
        setJourneyMode('in-train');
        return;
      }
      if (nearestStationInfo && nearestStationInfo.distM <= 120 && smoothedSpeedMps < 2) {
        setJourneyMode('station');
      }
      return;
    }

    if (demoSpeed !== 0) {
      if (destinationId && destSummary.reachedDestination) {
        setJourneyMode('exit');
      } else if (isSimPlaying) {
        setJourneyMode('in-train');
      } else if (overallProgress <= 0.02) {
        setJourneyMode('station');
      }
    }
  }, [
    autoDetectMode,
    demoSpeed,
    gpsStatus,
    gpsIsStale,
    coords,
    smoothedSpeedMps,
    nearestStationInfo,
    destinationId,
    totalEtaToDestination,
    isSimPlaying,
    overallProgress,
  ]);

  const jumpToStation = useCallback(
    (stationId: string) => {
      const originIdx = segments.findIndex((s) => s.fromStationId === stationId);
      if (originIdx !== -1) {
        setCursor({ idx: originIdx, progress: 0.02 });
        return;
      }
      const lastIdx = segments.length - 1;
      if (lastIdx >= 0 && segments[lastIdx]?.toStationId === stationId) {
        setCursor({ idx: lastIdx, progress: 1 });
      }
    },
    [segments]
  );

  const selectJourneyMode = useCallback((m: JourneyMode) => {
    setAutoDetectMode(false);
    setJourneyMode(m);
  }, []);

  const markBoarded = useCallback(() => {
    setJourneyMode('in-train');
    setIsSimPlaying(true);
  }, []);

  const markGotOff = useCallback(() => {
    setAutoDetectMode(false);
    setJourneyMode('exit');
  }, []);

  return {
    segments,
    activeSegment: activeSeg,
    segmentIndex: cursor.idx,
    segmentProgress: cursor.progress,
    overallProgress,
    currentStation,
    nextStation,
    passthroughStations,
    snappedStation,
    etaSeconds,
    effectiveHopSeconds,
    etaSource,
    remainingDistanceMeters,
    speedKmh,
    coords,
    gpsStatus,
    demoSpeed,
    setDemoSpeed,
    isSimPlaying,
    setIsSimPlaying,
    journeyMode,
    autoDetectMode,
    setAutoDetectMode,
    selectJourneyMode,
    markBoarded,
    markGotOff,
    jumpToStation,
    loggedHopsCount: Object.keys(observedTimings).length,
    resetObservedTimings,
    totalEtaToDestination,
  };
}
