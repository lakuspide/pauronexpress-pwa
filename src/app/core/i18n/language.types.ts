export const LANGUAGES = ['es', 'ca', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

export interface LanguageOption {
  readonly code: Language;
  readonly ariaLabel: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: 'es', ariaLabel: 'Cambiar idioma a español' },
  { code: 'ca', ariaLabel: 'Canviar idioma a català' },
  { code: 'en', ariaLabel: 'Switch language to English' },
] as const;

export interface LocalizedText {
  readonly es: string;
  readonly ca: string;
  readonly en: string;
}

export function pickLocalized(text: LocalizedText, language: Language): string {
  return text[language];
}
