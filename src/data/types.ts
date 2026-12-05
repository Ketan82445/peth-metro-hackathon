export type Language = 'en' | 'hi' | 'mr';

export type LineId = 'pink' | 'purple' | 'aqua' | 'orange';

export type Direction = 'inbound' | 'outbound';

export type StationStatus = 'open' | 'closed_passthrough' | 'proposed';

export type DataTier = 1 | 2 | 3;

export interface LocalizedText {
  en: string;
  hi: string;
  mr: string;
}

export interface MetroLine {
  id: LineId;
  code: string;
  name: LocalizedText;
  shortName: LocalizedText;
  corridorName: LocalizedText;
  color: string;
  accentSoft: string;
  status: 'operational' | 'proposed';
  tier: DataTier;
  directionLabels: {
    inbound: LocalizedText;
    outbound: LocalizedText;
  };
  stationIds: string[];
}

export interface MetroStation {
  id: string;
  lineIds: LineId[];
  name: LocalizedText;
  lat: number;
  lng: number;
  status: StationStatus;
  elevated: boolean;
  interchangeLines: LineId[];
  exits: string[];
  nearbyLandmark: LocalizedText;
  tier: DataTier;
}

export type SkylineTheme =
  | 'it_park'
  | 'expressway'
  | 'stadium'
  | 'cultural'
  | 'suburban_ridge'
  | 'university'
  | 'heritage_civic'
  | 'river_bridge'
  | 'tunnel';

export interface MetroSegment {
  id: string;
  packId: string;
  lineId: LineId;
  direction: Direction;
  order: number;
  fromStationId: string;
  toStationId: string;
  passthroughStationIds: string[];
  scheduledSeconds: number;
  distanceMeters: number;
  elevated: boolean;
  skylineTheme: SkylineTheme;
}

export interface FactItem {
  id: string;
  eraTag: 'then' | 'now' | 'both';
  text: LocalizedText;
  thenText: LocalizedText;
  nowText: LocalizedText;
  sourceTitle: string;
  sourceUrl: string;
  placeId: string;
  verified: boolean;
}

export interface SegmentPack {
  segmentId: string;
  tier: DataTier;
  verified: boolean;
  facts: FactItem[];
  closingLine: LocalizedText;
  outboundClosingLine?: LocalizedText;
}

export interface ObservedHopTiming {
  samples: number[];
  averageSeconds: number;
  lastUpdated: number;
}

export type ObservedTimingsMap = Record<string, ObservedHopTiming>;

export type CommuterMode = 'newcomer' | 'daily';

export type FallbackLevel = 1 | 2 | 3 | 4;

export interface GroundingSource {
  title: string;
  uri: string;
  kind: 'web' | 'maps' | 'pack';
  placeId?: string;
}

export interface BudgetBreakdown {
  etaSeconds: number;
  expectedLatencySec: number;
  closingReserveSec: number;
  wps: number;
  wordBudget: number;
}

export interface NarrateSentence {
  text: string;
  factId: string;
  eraTag: 'then' | 'now' | 'both';
  thenSummary: string;
  nowSummary: string;
  sourceTitle: string;
  sourceUrl: string;
  verified: boolean;
}

export interface LiveNarrateResult {
  sentences: NarrateSentence[];
  closingLine: string;
  confidence: 'high' | 'medium';
  groundingSources: GroundingSource[];
  budgetBreakdown: BudgetBreakdown;
  modelUsed: string;
  latencyMs: number;
  fallbackLevel: 'live';
}

export interface AskAnswerBlock {
  answer: string;
  thenSummary?: string;
  nowSummary?: string;
  confidence: 'high' | 'medium' | 'low';
  sources: GroundingSource[];
  modelUsed: string;
  latencyMs: number;
  usedTools: string[];
}

export interface AskResponsePayload {
  ok: boolean;
  grounded: AskAnswerBlock;
  ungrounded?: AskAnswerBlock;
}

export interface ServerCapabilities {
  ok: boolean;
  phase: number;
  liveGemini: boolean;
  mode: 'live_gemini' | 'offline_text';
  model: string;
  ttsModels: string[];
}

export type JourneyMode = 'station' | 'in-train' | 'exit';

export type NearbyCategory =
  | 'Food'
  | 'ATM'
  | 'Hospital'
  | 'Bus/Auto'
  | 'Heritage'
  | 'Parks'
  | 'Shopping';

export interface NearbyPlace {
  name: string;
  category: string;
  distanceText: string;
  walkMinutes: number;
  openStatus: string;
  whyRelevant: string;
  mapsUrl: string;
  placeId?: string;
}

export interface NearbyResponsePayload {
  ok: boolean;
  summary: string;
  places: NearbyPlace[];
  groundingSources: GroundingSource[];
  modelUsed?: string;
  latencyMs?: number;
  offlineFallback?: boolean;
}

export interface PuneLandmark {
  id: string;
  year: string;
  svgKey: 'shaniwar-wada' | 'dagdusheth' | 'sppu' | 'aga-khan' | 'sinhagad';
  nearestStation: LocalizedText;
  name: LocalizedText;
  summary: LocalizedText;
  thenText: LocalizedText;
  nowText: LocalizedText;
  sourceTitle: string;
  sourceUrl: string;
}


