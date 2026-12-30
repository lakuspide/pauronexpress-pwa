import type { TranslationKey } from '../../core/i18n/translations';

export interface FaqEntry {
  readonly id: string;
  readonly questionKey: TranslationKey;
  readonly answerKey: TranslationKey;
}

/**
 * Single source for the Help FAQ accordions and the FAQPage JSON-LD published
 * in index.html (Spanish copy). Keep both lists in sync.
 */
export const FAQ_ENTRIES: readonly FaqEntry[] = [
  { id: 'zones', questionKey: 'help.faq.q1', answerKey: 'help.faq.a1' },
  { id: 'pricing', questionKey: 'help.faq.q2', answerKey: 'help.faq.a2' },
  { id: 'lift', questionKey: 'help.faq.q3', answerKey: 'help.faq.a3' },
  { id: 'media', questionKey: 'help.faq.q4', answerKey: 'help.faq.a4' },
  { id: 'retention', questionKey: 'help.faq.q5', answerKey: 'help.faq.a5' },
  { id: 'google', questionKey: 'help.faq.q6', answerKey: 'help.faq.a6' },
  { id: 'pets-plants', questionKey: 'help.faq.q7', answerKey: 'help.faq.a7' },
] as const;

export const LEGAL_DOCUMENT_IDS = [
  'aviso-legal',
  'privacidad',
  'cookies',
  'condiciones',
] as const;
export type LegalDocumentId = (typeof LEGAL_DOCUMENT_IDS)[number];
