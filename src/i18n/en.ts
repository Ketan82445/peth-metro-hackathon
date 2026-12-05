import type { NearbyCategory } from '../data/types';

export interface Translations {
  statusLive: string;
  statusTextOnly: string;
  menuLabel: string;
  startWithSound: string;
  puneFromWindowSeat: string;
  tadkaGloss: string;
  aboutPethLine: string;
  desktopLayoutLabel: string;
  mobileFrame: string;
  expandedLayout: string;
  audioFirst: string;
  quickCommuter: string;
  explorer: string;
  marathiNumeralsLabel: string;
  demoRide: string;
  demo1x: string;
  demo4x: string;
  demoOff: string;
  replayIntro: string;
  landmarksTitle: string;
  telemetryTitle: string;
  passingNoStop: string;
  yourStopIsHere: string;
  directionLabel: string;
  modeStation: string;
  modeOnTrain: string;
  modeExit: string;
  modeAuto: string;
  undergroundMsg: string;
  offlineBannerMsg: string;
  slowGeminiMsg: string;
  locationOffMsg: string;
  cameraBlockedMsg: string;
  voiceUnavailableMsg: string;
  cameraLabel: string;
  snapFrame: string;
  uploadPhoto: string;
  closeLabel: string;
  photoAttached: string;
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  captionsOn: string;
  captionsOff: string;
  largeText: string;
  nextFact: string;
  approaching: string;
  nextStopLabel: string;
  etaGps: string;
  etaTimetable: string;
  destinationLabel: string;
  fullRideOption: string;
  differentStopLabel: string;
  hopsLogged: string;
  reset: string;
  thenLabel: string;
  nowLabel: string;
  sourcesLabel: string;
  verifiedLabel: string;
  liveGroundedUnverified: string;
  askPlaceholder: string;
  askButton: string;
  askingButton: string;
  quickChips: [string, string, string];
  receiptsLabel: string;
  withoutSources: string;
  withSearchMaps: string;
  playAnswer: string;
  footerCredit: string;
  exitsLabel: string;
  nextTrainIn: string;
  timetableEstimate: string;
  whatsAroundStation: string;
  iveBoarded: string;
  iveGotOff: string;
  interchangeHubTitle: string;
  aroundPrefix: string;
  radiusLabel: string;
  categories: Record<NearbyCategory, string>;
  exitQueryPlaceholder: string;
  findButton: string;
  walkButton: string;
  cachedStationGuide: string;
  skip: string;
  nearestMetro: string;
  tierLabel: string;
  tiers: Record<1 | 2 | 3 | 4, string>;
  modelsLabel: string;
  latenciesLabel: string;
  budgetMathLabel: string;
  wpsLabel: string;
  stubsLabel: string;
  speedUnit: string;
}

export const EN: Translations = {
  statusLive: 'Live',
  statusTextOnly: 'Text only',
  menuLabel: 'Menu',
  startWithSound: 'Start with sound',
  puneFromWindowSeat: 'Place Explainer for Transit & Heritage',
  tadkaGloss: "Where there's Pune, what could be missing?",
  aboutPethLine: 'PETH: Place Explainer for Transit & Heritage — your window seat guide to Pune Metro.',
  desktopLayoutLabel: 'Desktop layout',
  mobileFrame: 'Mobile frame',
  expandedLayout: 'Expanded',
  audioFirst: 'Audio-First',
  quickCommuter: 'Quick commuter',
  explorer: 'Explorer',
  marathiNumeralsLabel: 'Marathi numerals',
  demoRide: 'Demo ride',
  demo1x: '1x',
  demo4x: '4x',
  demoOff: 'Off',
  replayIntro: 'Replay intro',
  landmarksTitle: 'Pune landmarks',
  telemetryTitle: 'AI & fallback telemetry',
  passingNoStop: 'Passing, no stop',
  yourStopIsHere: 'Your stop is here',
  directionLabel: 'Direction',
  modeStation: 'Station',
  modeOnTrain: 'On train',
  modeExit: 'Exit',
  modeAuto: 'Auto-detect',
  undergroundMsg: "Underground. Using the timetable clock. GPS and the window view aren't available.",
  offlineBannerMsg: "You're offline. Showing saved facts as text.",
  slowGeminiMsg: 'Gemini is slow. Showing saved facts.',
  locationOffMsg: 'Location is off. Turn it on in browser settings, or tap "I\'m at a different stop".',
  cameraBlockedMsg: 'Camera is blocked. Choose a photo instead.',
  voiceUnavailableMsg: "Voice isn't available. Reading the text instead.",
  cameraLabel: 'Camera',
  snapFrame: 'Snap',
  uploadPhoto: 'Choose photo',
  closeLabel: 'Close',
  photoAttached: 'Photo attached',
  play: 'Play',
  pause: 'Pause',
  mute: 'Mute',
  unmute: 'Voice',
  captionsOn: 'Captions',
  captionsOff: 'Captions off',
  largeText: 'Aa',
  nextFact: 'Next fact',
  approaching: 'Approaching',
  nextStopLabel: 'Next stop',
  etaGps: 'GPS',
  etaTimetable: 'Timetable',
  destinationLabel: 'Where are you getting off?',
  fullRideOption: 'End of line',
  differentStopLabel: "I'm at a different stop",
  hopsLogged: 'hops timed',
  reset: 'Reset',
  thenLabel: 'Then',
  nowLabel: 'Now',
  sourcesLabel: 'Sources',
  verifiedLabel: 'Verified',
  liveGroundedUnverified: 'Live-grounded, not pre-verified',
  askPlaceholder: 'Ask what is outside…',
  askButton: 'Ask',
  askingButton: 'Asking…',
  quickChips: ['Then vs Now here', 'What is outside?', 'Best exit nearby'],
  receiptsLabel: 'Receipts: compare answers with and without sources',
  withoutSources: 'Without sources',
  withSearchMaps: 'With Search and Maps',
  playAnswer: 'Play',
  footerCredit:
    'Data & route references: Maha-Metro, PMC · Independent Build with Gemini hackathon project',
  exitsLabel: 'Exits',
  nextTrainIn: 'Next train in',
  timetableEstimate: 'Timetable estimate',
  whatsAroundStation: "What's around this station",
  iveBoarded: "I've boarded",
  iveGotOff: "I've got off",
  interchangeHubTitle: 'District Court 3-line interchange',
  aroundPrefix: 'Around',
  radiusLabel: 'Radius',
  categories: {
    Food: 'Food',
    ATM: 'ATM',
    Hospital: 'Hospital',
    'Bus/Auto': 'Bus/Auto',
    Heritage: 'Heritage',
    Parks: 'Parks',
    Shopping: 'Shopping',
  },
  exitQueryPlaceholder: 'e.g. Vegetarian lunch or walk to Metro Bhavan…',
  findButton: 'Find',
  walkButton: 'Walk',
  cachedStationGuide: "Cached station guide. You're offline.",
  skip: 'Skip',
  nearestMetro: 'Nearest metro',
  tierLabel: 'Active tier',
  tiers: {
    1: '1 Live Gemini and TTS',
    2: '2 Live text only',
    3: '3 Cached pack captions',
    4: '4 Station card',
  },
  modelsLabel: 'Models',
  latenciesLabel: 'Last latencies',
  budgetMathLabel: 'Word-budget math',
  wpsLabel: 'Measured WPS',
  stubsLabel: 'Endpoint mode',
  speedUnit: 'km/h',
};
