import { Component, input } from '@angular/core';
import type { Language } from '../../core/i18n/language.types';

@Component({
  selector: 'app-language-flag',
  template: `
    <svg
      class="h-3.5 w-5 shrink-0 rounded-[2px] ring-1 ring-black/10 dark:ring-white/20"
      [attr.viewBox]="code() === 'ca' ? '0 0 27 18' : '0 0 24 16'"
      aria-hidden="true"
      focusable="false"
    >
      @switch (code()) {
        @case ('es') {
          <rect width="24" height="16" fill="#AA151B" />
          <rect y="4" width="24" height="8" fill="#F1BF00" />
        }
        @case ('ca') {
          <rect width="27" height="18" fill="#FCDD09" />
          <rect x="3" width="3" height="18" fill="#DA121A" />
          <rect x="9" width="3" height="18" fill="#DA121A" />
          <rect x="15" width="3" height="18" fill="#DA121A" />
          <rect x="21" width="3" height="18" fill="#DA121A" />
        }
        @case ('en') {
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0 24 16M24 0 0 16" stroke="#ffffff" stroke-width="2.6" />
          <path d="M0 0 24 16M24 0 0 16" stroke="#C8102E" stroke-width="1.4" />
          <path d="M12 0v16M0 8h24" stroke="#ffffff" stroke-width="4.4" />
          <path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="2.4" />
        }
      }
    </svg>
  `,
})
export class LanguageFlag {
  readonly code = input.required<Language>();
}
