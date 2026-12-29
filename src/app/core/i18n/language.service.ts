import { Injectable, computed, signal } from '@angular/core';
import type { Language } from './language.types';
import { LANGUAGES } from './language.types';
import { TRANSLATIONS, type TranslationKey } from './translations';

const LANGUAGE_KEY = 'pauronexpress_lang_v1';

export type TranslationParams = Record<string, string | number | null | undefined>;

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly _language = signal<Language>(this.readInitialLanguage());
  readonly language = this._language.asReadonly();
  readonly isSpanish = computed(() => this._language() === 'es');

  constructor() {
    this.applyDocumentLanguage(this._language());
  }

  setLanguage(language: Language): void {
    this._language.set(language);
    this.applyDocumentLanguage(language);
    try {
      window.localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }

  /** Reads the active language signal, so template calls update reactively. */
  tr(key: TranslationKey | (string & {}), params?: TranslationParams): string {
    const dictionary: Record<string, string> = TRANSLATIONS[this._language()];
    const fallback: Record<string, string> = TRANSLATIONS.es;
    let text: string = dictionary[key] ?? fallback[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        text = text.replaceAll(`{${name}}`, value == null ? '' : String(value));
      }
    }
    return text;
  }

  formatNumber(amount: number): string {
    const rounded = Math.round(amount * 100) / 100;
    const locale = this._language() === 'ca' ? 'ca-ES' : this._language() === 'en' ? 'en-GB' : 'es-ES';
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
      maximumFractionDigits: 2,
      useGrouping: true,
    }).format(rounded);
  }

  /** Formats an amount as a plain number for the locale (kept for tests/back-compat). */
  formatEur(amount: number): string {
    return this.formatNumber(amount);
  }

  private readInitialLanguage(): Language {
    try {
      const stored = window.localStorage.getItem(LANGUAGE_KEY);
      if (stored && (LANGUAGES as readonly string[]).includes(stored)) {
        return stored as Language;
      }
    } catch {
      // Ignore storage errors
    }
    return 'es';
  }

  private applyDocumentLanguage(language: Language): void {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }
}
