import type { Language } from '../data/types';
import { EN, type Translations } from './en';
import { HI } from './hi';
import { MR } from './mr';

export type { Translations };

export const I18N: Record<Language, Translations> = {
  en: EN,
  hi: HI,
  mr: MR,
};

export function detectDefaultLanguage(): Language {
  if (typeof navigator === 'undefined') return 'en';
  const langs = [navigator.language, ...(navigator.languages ?? [])]
    .filter(Boolean)
    .map((l) => l.toLowerCase());
  for (const l of langs) {
    if (l.startsWith('mr')) return 'mr';
    if (l.startsWith('hi')) return 'hi';
  }
  return 'en';
}
