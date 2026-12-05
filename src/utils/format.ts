import type { Language } from '../data/types';

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toLocaleDigits(
  value: string | number,
  language: Language,
  useMarathiNumerals = language === 'mr',
): string {
  const str = String(value);
  if (!useMarathiNumerals) return str;
  return str.replace(/[0-9]/g, (d) => DEVANAGARI_DIGITS[Number(d)] ?? d);
}

export function formatMmSs(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDistText(
  meters: number,
  language: Language,
  useMarathiNumerals = language === 'mr',
): {
  display: string;
  ariaLabel: string;
} {
  const raw =
    meters >= 1000
      ? `${(meters / 1000).toFixed(2)} km`
      : `${Math.max(0, Math.round(meters))} m`;
  return {
    display: toLocaleDigits(raw, language, useMarathiNumerals),
    ariaLabel: raw,
  };
}
