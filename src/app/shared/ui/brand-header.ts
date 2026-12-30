import { NgOptimizedImage } from '@angular/common';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../core/i18n/language.service';
import { LANGUAGE_OPTIONS } from '../../core/i18n/language.types';
import { ThemeService } from '../../core/services/theme.service';
import { TruckAudioService } from '../../core/services/truck-audio.service';
import { LanguageFlag } from './language-flag';

@Component({
  selector: 'app-brand-header',
  imports: [NgOptimizedImage, RouterLink, LanguageFlag],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onDocumentEscape()',
  },
  template: `
    <header
      class="sticky top-0 z-40 border-b border-slate-200/80 bg-white/92 pt-[env(safe-area-inset-top)] backdrop-blur-md transition-colors dark:border-white/10 dark:bg-[#0B1324]/92"
    >
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:px-6 sm:py-2.5">
        <a
          routerLink="/"
          class="flex min-h-[44px] min-w-0 items-center gap-2 rounded-xl focus-visible:outline-2"
          [attr.aria-label]="lang.tr('brand.homeAria')"
        >
          <img
            ngSrc="/assets/webp/logo-pauronexpress.webp"
            alt="Logo PauronExpress"
            width="52"
            height="37"
            priority
            class="hidden h-8 w-auto shrink-0 rounded-md object-contain min-[360px]:block sm:h-9"
          />
          <div class="min-w-0 leading-tight">
            <span
              class="font-display block truncate text-[13px] font-extrabold italic tracking-tight text-brand-navy min-[380px]:text-[14px] sm:text-[17px] dark:text-white"
            >
              PAURON<span class="text-brand-red">EXPRESS</span>
            </span>
            <span
              class="block truncate text-[9px] font-semibold text-slate-600 min-[380px]:text-[10px] sm:text-[11px] dark:text-slate-400"
            >
              {{ lang.tr('brand.tagline') }}
            </span>
          </div>
        </a>

        <div class="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <!-- Compact language menu on phones: 44px targets without squeezing the brand -->
          <div class="relative sm:hidden" data-language-menu>
            <button
              type="button"
              (click)="toggleLanguageMenu()"
              [attr.aria-expanded]="languageMenuOpen()"
              aria-haspopup="menu"
              [attr.aria-label]="
                lang.tr('brand.languageAria') + ': ' + lang.tr('lang.' + lang.language())
              "
              class="inline-flex h-11 w-11 items-center justify-center gap-1 rounded-full border border-slate-200 bg-slate-50 text-brand-navy transition active:scale-95 dark:border-white/10 dark:bg-[#111B2E] dark:text-slate-100"
            >
              <app-language-flag [code]="lang.language()" />
              <svg
                class="h-3 w-3 text-slate-500 dark:text-slate-300"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            @if (languageMenuOpen()) {
              <div
                role="menu"
                [attr.aria-label]="lang.tr('brand.languageAria')"
                class="animate-sheet-enter absolute right-0 top-[calc(100%_+_6px)] z-50 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/15 dark:bg-[#0B1324]"
              >
                @for (option of languageOptions; track option.code) {
                  @let active = lang.language() === option.code;
                  <button
                    type="button"
                    role="menuitemradio"
                    [attr.aria-checked]="active"
                    [attr.aria-label]="option.ariaLabel"
                    (click)="selectLanguage(option.code)"
                    class="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm font-semibold text-brand-navy transition active:scale-[0.98] dark:text-slate-100"
                    [class.bg-[#EEF0FF]]="active"
                    [class.dark:bg-[#162744]]="active"
                  >
                    <app-language-flag [code]="option.code" />
                    <span class="flex-1">{{ lang.tr('lang.' + option.code) }}</span>
                    @if (active) {
                      <span class="text-brand-red dark:text-rose-300" aria-hidden="true">✓</span>
                    }
                  </button>
                }
              </div>
            }
          </div>

          <!-- Inline language flags on larger screens -->
          <div
            role="group"
            [attr.aria-label]="lang.tr('brand.languageAria')"
            class="hidden items-center gap-0.5 rounded-full border border-slate-200 bg-slate-50 p-0.5 sm:inline-flex dark:border-white/10 dark:bg-[#111B2E]"
          >
            @for (option of languageOptions; track option.code) {
              @let active = lang.language() === option.code;
              <button
                type="button"
                (click)="selectLanguage(option.code)"
                [attr.aria-pressed]="active"
                [attr.aria-label]="option.ariaLabel"
                [attr.title]="lang.tr('lang.' + option.code)"
                class="inline-flex h-9 min-w-[34px] items-center justify-center rounded-full px-1.5 transition sm:min-w-[38px]"
                [class.bg-brand-navy]="active"
                [class.dark:bg-brand-blue]="active"
              >
                <app-language-flag [code]="option.code" />
              </button>
            }
          </div>

          <button
            type="button"
            (click)="audio.toggleMute()"
            [attr.aria-label]="audio.muted() ? lang.tr('brand.soundOn') : lang.tr('brand.soundOff')"
            [attr.aria-pressed]="audio.muted()"
            class="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-brand-navy transition active:scale-95 sm:h-9 sm:w-9 dark:border-white/10 dark:bg-[#111B2E] dark:text-slate-100"
          >
            @if (audio.muted()) {
              <svg class="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            } @else {
              <svg class="h-4.5 w-4.5 text-brand-blue dark:text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            }
          </button>

          <button
            type="button"
            (click)="theme.toggle()"
            [attr.aria-label]="theme.isDark() ? lang.tr('brand.themeToLight') : lang.tr('brand.themeToDark')"
            class="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-brand-navy transition active:scale-95 sm:h-9 sm:w-9 dark:border-white/10 dark:bg-[#111B2E] dark:text-slate-100"
          >
            @if (theme.isDark()) {
              <svg class="h-4.5 w-4.5 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            } @else {
              <svg class="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            }
          </button>
        </div>
      </div>
    </header>
  `,
})
export class BrandHeader {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly audio = inject(TruckAudioService);
  protected readonly theme = inject(ThemeService);
  protected readonly lang = inject(LanguageService);
  protected readonly languageOptions = LANGUAGE_OPTIONS;
  protected readonly languageMenuOpen = signal<boolean>(false);

  protected toggleLanguageMenu(): void {
    this.languageMenuOpen.update((open) => !open);
  }

  protected selectLanguage(code: (typeof LANGUAGE_OPTIONS)[number]['code']): void {
    this.lang.setLanguage(code);
    this.languageMenuOpen.set(false);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.languageMenuOpen()) return;
    const target = event.target as Node | null;
    const menu = this.host.nativeElement.querySelector('[data-language-menu]');
    if (target && menu?.contains(target)) return;
    this.languageMenuOpen.set(false);
  }

  protected onDocumentEscape(): void {
    this.languageMenuOpen.set(false);
  }
}
