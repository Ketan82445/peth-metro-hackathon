import { useState, type FormEvent } from 'react';
import { Camera, ExternalLink, Play, Send, X } from 'lucide-react';
import type { GroundingSource, Language, MetroLine, MetroSegment, MetroStation } from '../data/types';
import type { Translations } from '../i18n';
import { postAsk } from '../lib/api';
import type { CompressedImage } from '../utils/image';

interface AskBarProps {
  activeLine: MetroLine;
  activeSegment: MetroSegment;
  currentStation: MetroStation;
  nextStation: MetroStation;
  passthroughStations: MetroStation[];
  coords: { lat: number; lng: number } | null;
  language: Language;
  t: Translations;
  attachedImage: CompressedImage | null;
  onClearImage: () => void;
  onOpenCamera: () => void;
  onPlayText: (text: string) => void;
  largeText: boolean;
}

interface AskState {
  grounded?: {
    answer: string;
    groundingSources: GroundingSource[];
    confidence: string;
  };
  ungrounded?: {
    answer: string;
  };
}

export function AskBar({
  activeLine,
  activeSegment,
  currentStation,
  nextStation,
  passthroughStations,
  coords,
  language,
  t,
  attachedImage,
  onClearImage,
  onOpenCamera,
  onPlayText,
  largeText,
}: AskBarProps) {
  const [question, setQuestion] = useState('');
  const [receiptsMode, setReceiptsMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [askData, setAskData] = useState<AskState | null>(null);

  const runAsk = async (raw: string) => {
    const q = raw.trim();
    if (!q || loading) return;
    setQuestion(q);
    setLoading(true);
    setErrorMsg(null);

    const res = await postAsk({
      question: q,
      language,
      receiptsMode,
      imageBase64: attachedImage?.base64,
      imageMimeType: attachedImage?.mimeType,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      context: {
        lineName: activeLine.name[language],
        fromStation: currentStation.name[language],
        toStation: nextStation.name[language],
        passThroughLandmarks: passthroughStations.map((s) => s.name[language]),
        direction: activeSegment.direction,
        elevated: activeSegment.elevated,
      },
    });

    setLoading(false);
    if (!res.ok || !res.grounded) {
      setErrorMsg(res.error || t.statusTextOnly);
      return;
    }
    setAskData({
      grounded: res.grounded,
      ungrounded: res.ungrounded,
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runAsk(question);
  };

  return (
    <section
      aria-label={t.askButton}
      className="rounded-[12px] border border-[var(--border-warm)] bg-white p-4"
    >
      {attachedImage && (
        <div className="mb-2.5 inline-flex items-center gap-2 rounded-[10px] border border-[var(--kesari)] bg-[var(--bg-soft)] px-2.5 py-1 text-xs font-semibold text-[#1F1712]">
          <img
            src={attachedImage.dataUrl}
            alt={t.photoAttached}
            className="h-6 w-8 rounded-[4px] object-cover"
          />
          <span>{t.photoAttached}</span>
          <button
            type="button"
            onClick={onClearImage}
            aria-label={t.closeLabel}
            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded text-[#1F1712]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2 min-[360px]:flex-nowrap">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t.askPlaceholder}
          aria-label={t.askPlaceholder}
          className="min-h-[44px] w-full min-w-0 rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] px-3 text-sm font-medium text-[#1F1712] placeholder:text-[#786A60] min-[360px]:w-auto min-[360px]:flex-1"
        />

        <div className="flex w-full items-center justify-end gap-2 min-[360px]:w-auto">
          <button
            type="button"
            onClick={onOpenCamera}
            aria-label={t.cameraLabel}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-soft)] text-[var(--kesari-deep)]"
          >
            <Camera className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="submit"
            disabled={loading || question.trim().length === 0}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--kesari-deep)] px-4 text-sm font-bold text-white disabled:opacity-50 min-[360px]:flex-initial"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? t.askingButton : t.askButton}</span>
          </button>
        </div>
      </form>

      {/* 3 Quick Chips */}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {t.quickChips.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={loading}
            onClick={() => void runAsk(chip)}
            className="min-h-[44px] rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-soft)] px-3 text-xs font-bold text-[#1F1712]"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Receipts Switch */}
      <div className="mt-3 border-t border-[var(--border-warm)] pt-3">
        <button
          type="button"
          role="switch"
          aria-checked={receiptsMode}
          onClick={() => setReceiptsMode((r) => !r)}
          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-app)] px-3 py-2 text-left text-xs font-bold text-[#1F1712]"
        >
          <span>{t.receiptsLabel}</span>
          <span
            className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-[var(--border-warm)] p-0.5 ${
              receiptsMode ? 'bg-[var(--kesari-deep)]' : 'bg-[#DFD2C5]'
            }`}
            aria-hidden="true"
          >
            <span
              className={`h-4 w-4 rounded-full bg-white transition-transform ${
                receiptsMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </div>

      {errorMsg && (
        <p role="alert" className="mt-2 text-xs font-bold text-[var(--kesari-deep)]">
          {errorMsg}
        </p>
      )}

      {/* Notched Ticket Stub Receipts Cards */}
      {askData && (
        <div className={`mt-3 grid gap-3 ${askData.ungrounded ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
          {askData.ungrounded && (
            <div className="ticket-stub min-w-0 border-2 border-dashed border-[#B5A394] bg-[var(--bg-app)] p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#5F5248]">
                  {t.withoutSources}
                </span>
                <button
                  type="button"
                  onClick={() => onPlayText(askData.ungrounded!.answer)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] border border-[var(--border-warm)] bg-white px-3 text-xs font-bold text-[#1F1712]"
                >
                  <Play className="h-3.5 w-3.5 text-[var(--kesari-deep)]" aria-hidden="true" />
                  <span>{t.playAnswer}</span>
                </button>
              </div>
              <p className={`leading-[1.6] text-[#1F1712] ${largeText ? 'text-lg' : 'text-sm'}`}>
                {askData.ungrounded.answer}
              </p>
            </div>
          )}

          {askData.grounded && (
            <div className="ticket-stub min-w-0 border-2 border-[var(--kesari)] bg-[var(--bg-soft)] p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--kesari-deep)]">
                  {t.withSearchMaps}
                </span>
                <button
                  type="button"
                  onClick={() => onPlayText(askData.grounded!.answer)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] bg-[var(--kesari-deep)] px-3 text-xs font-bold text-white"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.playAnswer}</span>
                </button>
              </div>
              <p className={`leading-[1.6] text-[#1F1712] ${largeText ? 'text-lg' : 'text-sm'}`}>
                {askData.grounded.answer}
              </p>

              {askData.grounded.groundingSources.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {askData.grounded.groundingSources.map((src, idx) => (
                    <a
                      key={`${src.uri}-${idx}`}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ticket-chip inline-flex min-h-[44px] max-w-full items-center gap-1 bg-white px-3.5 py-1.5 text-xs font-bold text-[#1F1712]"
                    >
                      <span className="max-w-[190px] truncate">{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-[var(--kesari-deep)]" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
