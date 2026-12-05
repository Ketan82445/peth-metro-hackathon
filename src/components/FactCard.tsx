import { useState, type ReactNode } from 'react';
import { CheckCircle2, ExternalLink } from 'lucide-react';
import type { GroundingSource } from '../data/types';
import type { ActiveFactView } from '../hooks/useNarrationAudio';
import type { Translations } from '../i18n';
import { PaithaniBorder } from './PuneriMotifs';

interface FactCardProps {
  activeItem: ActiveFactView | undefined;
  groundingSources: GroundingSource[];
  t: Translations;
  largeText: boolean;
}

function highlightEraYears(text: string): ReactNode[] {
  const parts = text.split(/(\b(?:1[6-9]\d{2}|20[0-2]\d)\b|[१२][०६७८९०-९]{3})/g);
  return parts.map((part, idx) => {
    if (/^(?:1[6-9]\d{2}|20[0-2]\d|[१२][०६७८९०-९]{3})$/.test(part)) {
      return (
        <span key={idx} className="font-bold text-[var(--kesari-deep)]">
          {part}
        </span>
      );
    }
    return part;
  });
}

export function FactCard({
  activeItem,
  groundingSources,
  t,
  largeText,
}: FactCardProps) {
  const [era, setEra] = useState<'then' | 'now'>('then');

  const content =
    era === 'then'
      ? activeItem?.thenText || activeItem?.text || ''
      : activeItem?.nowText || activeItem?.text || '';

  return (
    <section
      aria-label="Heritage Fact Card"
      className="rounded-[12px] border border-[var(--border-warm)] bg-white p-4"
    >
      {/* Then / Now Toggle */}
      <div className="flex items-center justify-between gap-2">
        <div
          className="inline-flex rounded-[10px] border border-[var(--border-warm)] bg-[var(--bg-soft)] p-1"
          role="group"
          aria-label={`${t.thenLabel} / ${t.nowLabel}`}
        >
          {(
            [
              { id: 'then', label: t.thenLabel },
              { id: 'now', label: t.nowLabel },
            ] as const
          ).map((tab) => {
            const active = era === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setEra(tab.id)}
                className={`min-h-[44px] rounded-[8px] px-4 text-sm font-bold ${
                  active
                    ? 'bg-[var(--kesari-deep)] text-white'
                    : 'text-[#1F1712] hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Then = cream paper + Paithani trim + 4px orange border; Now = clean white + subtle morpankhi stripe */}
      {era === 'then' ? (
        <div className="mt-3 overflow-hidden rounded-[10px] border border-[var(--border-warm)] border-l-4 border-l-[var(--kesari)] bg-[#FFF8EB] text-[#1F1712]">
          <PaithaniBorder />
          <div className="p-4">
            <p
              className={`font-then font-medium leading-[1.65] ${
                largeText ? 'text-[20px]' : 'text-[17px]'
              }`}
            >
              {highlightEraYears(content)}
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-[10px] border border-[var(--border-warm)] border-l-4 border-l-[#123A3D] bg-[var(--bg-app)] p-4 text-[#1F1712]">
          <p
            className={`font-medium leading-[1.65] ${
              largeText ? 'text-[20px]' : 'text-[17px]'
            }`}
          >
            {content}
          </p>
        </div>
      )}

      {/* Notched Ticket Stub Source Chips (never interrupts audio) */}
      <div className="mt-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#5F5248]">
            {t.sourcesLabel}
          </p>
          {activeItem && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#123A3D]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--kesari-deep)]" aria-hidden="true" />
              <span>
                {activeItem.verified ? t.verifiedLabel : t.liveGroundedUnverified}
              </span>
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {groundingSources.map((src, i) => (
            <a
              key={`${src.uri}-${i}`}
              href={src.uri}
              target="_blank"
              rel="noopener noreferrer"
              className="ticket-chip inline-flex min-h-[44px] max-w-full items-center gap-1.5 border border-[var(--border-warm)] bg-[var(--bg-soft)] px-4 py-2 text-xs font-bold text-[#1F1712] hover:bg-[#FFE4CC]"
            >
              <span className="max-w-[220px] truncate">{src.title}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--kesari-deep)]" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
