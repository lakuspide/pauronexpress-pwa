import { NgOptimizedImage } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../core/i18n/language.service';
import { LANGUAGE_OPTIONS } from '../../core/i18n/language.types';
import { ThemeService } from '../../core/services/theme.service';
import { TruckAudioService } from '../../core/services/truck-audio.service';

@Component({
  selector: 'app-brand-header',
  imports: [NgOptimizedImage, RouterLink],
  template: `
    <header
      class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/92 backdrop-blur-md transition-colors dark:border-white/10 dark:bg-[#0B1324]/92"
    >
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
        <a
          routerLink="/"
          class="flex min-w-0 items-center gap-2 rounded-xl focus-visible:outline-2"
          [attr.aria-label]="lang.tr('brand.homeAria')"
        >
          <img
            ngSrc="/assets/webp/logo-pauronexpress.webp"
            alt="Logo PauronExpress"
            width="52"
            height="37"
            priority
            class="h-8 w-auto shrink-0 rounded-md object-contain sm:h-9"
          />
          <div class="min-w-0 leading-tight">
            <span class="font-display block truncate text-[14px] font-extrabold italic tracking-tight text-brand-navy dark:text-white sm:text-[17px]">
              PAURON<span class="text-brand-red">EXPRESS</span>
            </span>
            <span class="block truncate text-[10px] font-semibold text-slate-600 dark:text-slate-400 sm:text-[11px]">
              {{ lang.tr('brand.tagline') }}
            </span>
          </div>
        </a>

        <div class="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <div
            role="group"
            [attr.aria-label]="lang.tr('brand.languageAria')"
            class="inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-slate-50 p-0.5 dark:border-white/10 dark:bg-[#111B2E]"
          >
            @for (option of languageOptions; track option.code) {
              @let active = lang.language() === option.code;
              <button
                type="button"
                (click)="selectLanguage(option.code)"
                [attr.aria-pressed]="active"
                [attr.aria-label]="option.ariaLabel"
                [attr.title]="lang.tr('lang.' + option.code)"
                class="inline-flex h-7 min-w-[26px] items-center justify-center rounded-full px-1 transition sm:min-w-[30px]"
                [class.bg-brand-navy]="active"
                [class.dark:bg-brand-blue]="active"
              >
                @switch (option.code) {
                  @case ('es') {
                    <svg
                      class="h-3 w-[18px] shrink-0 rounded-[2px] ring-1 ring-black/10 sm:h-3.5 sm:w-[21px] dark:ring-white/20"
                      viewBox="0 0 24 16"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <rect width="24" height="16" fill="#AA151B" />
                      <rect y="4" width="24" height="8" fill="#F1BF00" />
                    </svg>
                  }
                  @case ('ca') {
                    <svg
                      class="h-3 w-[18px] shrink-0 rounded-[2px] ring-1 ring-black/10 sm:h-3.5 sm:w-[21px] dark:ring-white/20"
                      viewBox="0 0 27 18"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <rect width="27" height="18" fill="#FCDD09" />
                      <rect x="3" width="3" height="18" fill="#DA121A" />
                      <rect x="9" width="3" height="18" fill="#DA121A" />
                      <rect x="15" width="3" height="18" fill="#DA121A" />
                      <rect x="21" width="3" height="18" fill="#DA121A" />
                    </svg>
                  }
                  @case ('en') {
                    <svg
                      class="h-3 w-[18px] shrink-0 rounded-[2px] ring-1 ring-black/10 sm:h-3.5 sm:w-[21px] dark:ring-white/20"
                      viewBox="0 0 24 16"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <rect width="24" height="16" fill="#012169" />
                      <path d="M0 0 24 16M24 0 0 16" stroke="#ffffff" stroke-width="2.6" />
                      <path d="M0 0 24 16M24 0 0 16" stroke="#C8102E" stroke-width="1.4" />
                      <path d="M12 0v16M0 8h24" stroke="#ffffff" stroke-width="4.4" />
                      <path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="2.4" />
                    </svg>
                  }
                }
              </button>
            }
          </div>

          <button
            type="button"
            (click)="audio.toggleMute()"
            [attr.aria-label]="audio.muted() ? lang.tr('brand.soundOn') : lang.tr('brand.soundOff')"
            [attr.aria-pressed]="audio.muted()"
            class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-brand-navy transition active:scale-95 dark:border-white/10 dark:bg-[#111B2E] dark:text-slate-100"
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
            class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-brand-navy transition active:scale-95 dark:border-white/10 dark:bg-[#111B2E] dark:text-slate-100"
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
  protected readonly audio = inject(TruckAudioService);
  protected readonly theme = inject(ThemeService);
  protected readonly lang = inject(LanguageService);
  protected readonly languageOptions = LANGUAGE_OPTIONS;

  protected selectLanguage(code: (typeof LANGUAGE_OPTIONS)[number]['code']): void {
    this.lang.setLanguage(code);
  }
}
