import type { MetroSegment, MetroStation } from '../data/types';

const EARTH_RADIUS_M = 6371000;

export function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface SegmentSnapResult {
  segmentIndex: number;
  segment: MetroSegment;
  progress: number; // 0..1 along segment
  distanceToCorridorMeters: number;
  remainingDistanceMeters: number;
  nearestStationId: string;
  nearestStationDistanceMeters: number;
}

/**
 * Projects a GPS point onto each segment along the selected route in local equirectangular coordinates
 * to identify the active hop and remaining distance to the next stop.
 */
export function snapToRouteSegments(
  lat: number,
  lng: number,
  segments: MetroSegment[],
  stationMap: Record<string, MetroStation>
): SegmentSnapResult | null {
  if (segments.length === 0) return null;

  let best: SegmentSnapResult | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  const cosLat = Math.cos(toRad(lat));
  const mPerDegLat = 111320;
  const mPerDegLng = 111320 * cosLat;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const from = stationMap[seg.fromStationId];
    const to = stationMap[seg.toStationId];
    if (!from || !to) continue;

    const ax = (from.lng - lng) * mPerDegLng;
    const ay = (from.lat - lat) * mPerDegLat;
    const bx = (to.lng - lng) * mPerDegLng;
    const by = (to.lat - lat) * mPerDegLat;

    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby;

    let t = 0;
    if (abLenSq > 1e-6) {
      // Closest point on AB to origin (0,0) = P
      t = -(ax * abx + ay * aby) / abLenSq;
      t = Math.max(0, Math.min(1, t));
    }

    const cx = ax + t * abx;
    const cy = ay + t * aby;
    const perpDist = Math.hypot(cx, cy);

    const distFrom = Math.hypot(ax, ay);
    const distTo = Math.hypot(bx, by);
    const nearestStationId = distFrom <= distTo ? from.id : to.id;
    const nearestStationDistanceMeters = Math.round(Math.min(distFrom, distTo));

    if (perpDist < bestScore) {
      bestScore = perpDist;
      const directToNext = haversineMeters(lat, lng, to.lat, to.lng);
      const remainingDistanceMeters = Math.round(
        Math.min(seg.distanceMeters, Math.max(0, (1 - t) * seg.distanceMeters * 0.6 + directToNext * 0.4))
      );

      best = {
        segmentIndex: i,
        segment: seg,
        progress: t,
        distanceToCorridorMeters: Math.round(perpDist),
        remainingDistanceMeters,
        nearestStationId,
        nearestStationDistanceMeters,
      };
    }
  }

  return best;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} km`;
  }
  return `${Math.max(0, Math.round(meters))} m`;
}
