import { useEffect, useMemo, useState } from 'react';
import {
  getOperationalStationsForRide,
  getOrderedStationsForRide,
  LINE_MAP,
  STATION_MAP,
} from './data';
import type { CommuterMode, Direction, LineId } from './data/types';
import { useNarrationAudio } from './hooks/useNarrationAudio';
import { useTransitEngine } from './hooks/useTransitEngine';
import { detectDefaultLanguage, I18N } from './i18n';
import type { CompressedImage } from './utils/image';
import { AskBar } from './components/AskBar';
import { LandmarksDrawer, TelemetryDrawer } from './components/Drawers';
import { ExitView } from './components/ExitView';
import { FactCard } from './components/FactCard';
import { OpeningIntro } from './components/OpeningIntro';
import { MetroWindow } from './components/MetroWindow';
import { NextStopBoard } from './components/NextStopBoard';
import { RouteStrip } from './components/RouteStrip';
import { StationView } from './components/StationView';
import { TopBar } from './components/TopBar';

export function App() {
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [lineId, setLineId] = useState<LineId>('pink');
  const [direction, setDirection] = useState<Direction>('inbound');
  const [language, setLanguage] = useState(detectDefaultLanguage);
  const [commuterMode, setCommuterMode] = useState<CommuterMode>('newcomer');
  const [destinationId, setDestinationId] = useState<string | null>(null);

  const [audioFirst, setAudioFirst] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [largeText, setLargeText] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [attachedImage, setAttachedImage] = useState<CompressedImage | null>(null);
  const [landmarksOpen, setLandmarksOpen] = useState(false);
  const [telemetryOpen, setTelemetryOpen] = useState(false);

  // Set <html lang> dynamically for locl font-feature-settings
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const activeLine = LINE_MAP[lineId];
  const t = I18N[language];

  const orderedStations = useMemo(
    () => getOrderedStationsForRide(lineId, direction),
    [lineId, direction]
  );
  const operationalStations = useMemo(
    () => getOperationalStationsForRide(lineId, direction),
    [lineId, direction]
  );

  // Defer GPS permission prompt while opening intro is visible
  const transit = useTransitEngine({
    lineId,
    direction,
    destinationId,
    gpsEnabled: !showIntro,
  });

  const audio = useNarrationAudio({
    activeSegment: transit.activeSegment,
    fromStation: transit.currentStation,
    toStation: transit.nextStation,
    passthroughStations: transit.passthroughStations,
    direction,
    language,
    commuterMode,
    etaSeconds: transit.etaSeconds,
    coords: transit.coords,
    demoSpeed: transit.demoSpeed,
    activeOnTrain: transit.journeyMode === 'in-train',
  });

  const destinationStation = destinationId ? STATION_MAP[destinationId] ?? null : null;
  const activeStation =
    transit.journeyMode === 'exit'
      ? destinationStation ?? transit.nextStation ?? transit.currentStation
      : transit.snappedStation;

  const isEffectivePlaying =
    transit.journeyMode === 'in-train' &&
    audio.isPlaying &&
    (transit.demoSpeed === 0 || transit.isSimPlaying);

  const handleTogglePlay = () => {
    audio.unlockAudio();
    const next = !audio.isPlaying;
    audio.setIsPlaying(next);
    if (transit.demoSpeed !== 0) {
      transit.setIsSimPlaying(next);
    }
  };

  const handleToggleMute = () => {
    audio.unlockAudio();
    audio.setIsMuted((m) => !m);
  };

  const handleToggleAudioFirst = () => {
    audio.unlockAudio();
    setAudioFirst((prev) => {
      const next = !prev;
      if (next) {
        setLargeText(true);
        audio.setIsMuted(false);
        setCaptionsEnabled(true);
      }
      return next;
    });
  };

  const handleSelectLine = (nextId: LineId) => {
    if (nextId === lineId) return;
    setLineId(nextId);
    setDestinationId(null);
  };

  const handleToggleDirection = () => {
    setDirection((d) => (d === 'inbound' ? 'outbound' : 'inbound'));
    setDestinationId(null);
  };

  const modeTabs = [
    { id: 'station' as const, label: t.modeStation },
    { id: 'in-train' as const, label: t.modeOnTrain },
    { id: 'exit' as const, label: t.modeExit },
  ];
  const activeTabIndex = modeTabs.findIndex((tab) => tab.id === transit.journeyMode);

  const showOfflineBanner = audio.fallbackLevel === 4;
  const showGpsDeniedBanner =
    !showOfflineBanner &&
    transit.demoSpeed === 0 &&
    transit.gpsStatus === 'denied' &&
    transit.journeyMode === 'in-train';

  return (
    <div
      data-audio-first={audioFirst ? 'true' : undefined}
      className={`flex min-h-dvh flex-col bg-[var(--bg-app)] text-[#1F1712] ${
        audioFirst ? 'audio-first' : ''
      }`}
    >
      {showIntro && (
        <OpeningIntro
          language={language}
          copy={t}
          isMuted={audio.isMuted}
          onComplete={() => setShowIntro(false)}
        />
      )}

      {/* 1. Top Bar */}
      <TopBar
        language={language}
        onSelectLanguage={setLanguage}
        isLive={audio.fallbackLevel <= 2}
        audioFirst={audioFirst}
        onToggleAudioFirst={handleToggleAudioFirst}
        commuterMode={commuterMode}
        onSelectCommuterMode={setCommuterMode}
        demoSpeed={transit.demoSpeed}
        onSelectDemoSpeed={(s) => {
          transit.setDemoSpeed(s);
          if (s !== 0) transit.setIsSimPlaying(true);
        }}
        onReplayIntro={() => setShowIntro(true)}
        onToggleLandmarks={() => setLandmarksOpen((o) => !o)}
        onToggleTelemetry={() => setTelemetryOpen((o) => !o)}
        t={t}
      />

      <main className="mx-auto w-full max-w-md flex-1 space-y-3 bg-[var(--bg-app)] px-2.5 py-3 sm:px-4 md:max-w-2xl lg:max-w-5xl lg:space-y-4">
        {(showOfflineBanner || showGpsDeniedBanner) && (
          <div
            role="status"
            className="rounded-[10px] border border-[var(--border-warm)] border-l-4 border-l-[var(--kesari)] bg-white px-3 py-2 text-xs font-semibold text-[#1F1712]"
          >
            {showOfflineBanner ? t.offlineBannerMsg : t.locationOffMsg}
          </div>
        )}

        {/* 2. Horizontal Route Strip + Line Chips + Direction */}
        <RouteStrip
          activeLine={activeLine}
          lineId={lineId}
          onSelectLine={handleSelectLine}
          direction={direction}
          onToggleDirection={handleToggleDirection}
          orderedStations={orderedStations}
          segments={transit.segments}
          segmentIndex={transit.segmentIndex}
          segmentProgress={transit.segmentProgress}
          nextStationId={transit.nextStation.id}
          onInspectStation={(stId) => {
            transit.jumpToStation(stId);
            transit.selectJourneyMode('station');
          }}
          language={language}
          t={t}
        />

        {/* 3. Mode Tabs with Sliding Orange Underline */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            role="tablist"
            aria-label="Journey Mode"
            className="relative grid min-w-0 flex-1 grid-cols-3 rounded-[10px] border border-[var(--border-warm)] bg-white p-1"
          >
            {modeTabs.map((tab) => {
              const selected = transit.journeyMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => transit.selectJourneyMode(tab.id)}
                  className={`min-h-[44px] truncate rounded-[8px] px-1 text-xs font-bold whitespace-nowrap min-[360px]:px-2 min-[360px]:text-sm ${
                    selected ? 'text-[var(--kesari-deep)]' : 'text-[#5F5248]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <span
              className="pointer-events-none absolute bottom-1 left-1 h-[3px] w-[calc((100%-8px)/3)] bg-[var(--kesari-deep)] transition-transform duration-200"
              style={{ transform: `translateX(${Math.max(0, activeTabIndex) * 100}%)` }}
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            onClick={() => transit.setAutoDetectMode(!transit.autoDetectMode)}
            aria-pressed={transit.autoDetectMode}
            className={`min-h-[44px] shrink-0 rounded-[10px] border px-2 text-xs font-bold whitespace-nowrap min-[360px]:px-3 ${
              transit.autoDetectMode
                ? 'border-[var(--kesari-deep)] bg-[var(--kesari-deep)] text-white'
                : 'border-[var(--border-warm)] bg-white text-[#1F1712]'
            }`}
          >
            {t.modeAuto}
          </button>
        </div>

        {/* Optional Landmarks & Telemetry Drawers */}
        {landmarksOpen && (
          <LandmarksDrawer
            language={language}
            t={t}
            onPlayText={(txt) => void audio.speakText(txt)}
            onClose={() => setLandmarksOpen(false)}
          />
        )}

        {telemetryOpen && (
          <TelemetryDrawer
            fallbackLevel={audio.fallbackLevel}
            capabilities={audio.capabilities}
            modelUsed={audio.modelUsed}
            ttsModelUsed={audio.ttsModelUsed}
            lastNarrateLatencyMs={audio.lastNarrateLatencyMs}
            lastTtsLatencyMs={audio.lastTtsLatencyMs}
            budgetBreakdown={audio.budgetBreakdown}
            observedWps={audio.observedWps}
            t={t}
            onClose={() => setTelemetryOpen(false)}
          />
        )}

        {/* Station Mode */}
        {transit.journeyMode === 'station' && (
          <StationView
            activeLine={activeLine}
            station={activeStation}
            destinationStation={destinationStation}
            operationalStations={operationalStations}
            onSelectStation={transit.jumpToStation}
            onSelectLine={handleSelectLine}
            onBoarded={() => {
              audio.unlockAudio();
              audio.setIsPlaying(true);
              transit.markBoarded();
            }}
            onOpenExitMode={() => transit.selectJourneyMode('exit')}
            language={language}
            t={t}
          />
        )}

        {/* On Train Mode: responsive 2-column grid on desktop (lg:), single column on mobile/tablet */}
        {transit.journeyMode === 'in-train' && (
          <div className="grid gap-3.5 lg:grid-cols-12 lg:items-start">
            <div className="space-y-3.5 lg:col-span-7">
              <MetroWindow
                activeSegment={transit.activeSegment}
                speedKmh={transit.speedKmh}
                language={language}
                t={t}
                activeCaptionText={audio.activeCaptionText}
                isClosingLineActive={audio.isClosingLineActive}
                isPlaying={isEffectivePlaying}
                voiceUnlocked={audio.voiceUnlocked}
                onUnlockAudio={audio.unlockAudio}
                onTogglePlay={handleTogglePlay}
                isMuted={audio.isMuted}
                onToggleMute={handleToggleMute}
                captionsEnabled={captionsEnabled}
                onToggleCaptions={() => setCaptionsEnabled((c) => !c)}
                largeText={largeText || audioFirst}
                onToggleLargeText={() => setLargeText((l) => !l)}
                onNextFact={audio.advanceFact}
                showNextFact={audio.fallbackLevel >= 3}
                cameraOpen={cameraOpen}
                onSetCameraOpen={setCameraOpen}
                onAttachImage={(img) => setAttachedImage(img)}
              />

              <FactCard
                activeItem={audio.activeItem}
                groundingSources={audio.groundingSources}
                t={t}
                largeText={largeText || audioFirst}
              />
            </div>

            <div className="space-y-3.5 lg:col-span-5">
              <NextStopBoard
                nextStation={transit.nextStation}
                currentStation={transit.currentStation}
                operationalStations={operationalStations}
                etaSeconds={transit.etaSeconds}
                effectiveHopSeconds={transit.effectiveHopSeconds}
                remainingDistanceMeters={transit.remainingDistanceMeters}
                speedKmh={transit.speedKmh}
                etaSource={transit.etaSource}
                destinationId={destinationId}
                onSelectDestination={setDestinationId}
                onSelectManualStop={transit.jumpToStation}
                onGotOff={transit.markGotOff}
                loggedHopsCount={transit.loggedHopsCount}
                onResetHops={transit.resetObservedTimings}
                language={language}
                t={t}
              />

              <AskBar
                activeLine={activeLine}
                activeSegment={transit.activeSegment}
                currentStation={transit.currentStation}
                nextStation={transit.nextStation}
                passthroughStations={transit.passthroughStations}
                coords={transit.coords}
                language={language}
                t={t}
                attachedImage={attachedImage}
                onClearImage={() => setAttachedImage(null)}
                onOpenCamera={() => setCameraOpen(true)}
                onPlayText={(txt) => void audio.speakText(txt)}
                largeText={largeText || audioFirst}
              />
            </div>
          </div>
        )}

        {/* Exit Mode */}
        {transit.journeyMode === 'exit' && (
          <ExitView
            station={activeStation}
            operationalStations={operationalStations}
            onSelectStation={(stId) => {
              setDestinationId(stId);
              transit.jumpToStation(stId);
            }}
            language={language}
            commuterMode={commuterMode}
            t={t}
            onPlayText={(txt) => void audio.speakText(txt)}
            audioFirst={audioFirst}
          />
        )}
      </main>

      {/* 8. Footer */}
      <footer className="border-t border-[var(--border-warm)] bg-white px-4 py-4 text-center text-xs font-medium text-[#5F5248]">
        <div className="mx-auto max-w-md md:max-w-2xl lg:max-w-5xl">
          <p>{t.footerCredit}</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
