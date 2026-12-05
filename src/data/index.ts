import linesRaw from './lines.json';
import stationsRaw from './stations.json';
import segmentsRaw from './segments.json';
import packsRaw from './packs.json';
import landmarksRaw from './landmarks.json';
import type {
  Direction,
  LineId,
  MetroLine,
  MetroSegment,
  MetroStation,
  PuneLandmark,
  SegmentPack,
} from './types';

export const LINES = linesRaw as MetroLine[];
export const STATIONS = stationsRaw as MetroStation[];
export const SEGMENTS = segmentsRaw as MetroSegment[];
export const PACKS = packsRaw as SegmentPack[];
export const LANDMARKS = landmarksRaw as PuneLandmark[];

export const LINE_MAP: Record<LineId, MetroLine> = LINES.reduce(
  (acc, line) => {
    acc[line.id] = line;
    return acc;
  },
  {} as Record<LineId, MetroLine>
);

export const STATION_MAP: Record<string, MetroStation> = STATIONS.reduce(
  (acc, station) => {
    acc[station.id] = station;
    return acc;
  },
  {} as Record<string, MetroStation>
);

export const PACK_MAP: Record<string, SegmentPack> = PACKS.reduce(
  (acc, pack) => {
    acc[pack.segmentId] = pack;
    return acc;
  },
  {} as Record<string, SegmentPack>
);

export function getSegmentsForRide(lineId: LineId, direction: Direction): MetroSegment[] {
  return SEGMENTS.filter((s) => s.lineId === lineId && s.direction === direction).sort(
    (a, b) => a.order - b.order
  );
}

export function getOrderedStationsForRide(lineId: LineId, direction: Direction): MetroStation[] {
  const line = LINE_MAP[lineId];
  const ids = direction === 'inbound' ? line.stationIds : [...line.stationIds].reverse();
  return ids.map((id) => STATION_MAP[id]).filter((s): s is MetroStation => Boolean(s));
}

export function getOperationalStationsForRide(lineId: LineId, direction: Direction): MetroStation[] {
  return getOrderedStationsForRide(lineId, direction).filter((s) => s.status !== 'closed_passthrough');
}
