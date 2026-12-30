import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { LanguageService } from '../../core/i18n/language.service';

interface NavItem {
  readonly link: string;
  readonly label: string;
  readonly active: boolean;
  readonly kind: 'home' | 'section' | 'moves' | 'help';
}

@Component({
  selector: 'app-bottom-nav',
  imports: [RouterLink],
  template: `
    <nav
      [attr.aria-label]="lang.tr('nav.mainAria')"
      class="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-colors dark:border-white/10 dark:bg-[#0B1324]/95"
    >
      <div class="mx-auto grid max-w-6xl grid-cols-4">
        @for (item of items(); track item.kind) {
          <a
            [routerLink]="item.link"
            [attr.aria-current]="item.active ? 'page' : null"
            (click)="onItemClick(item, $event)"
            class="flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-semibold transition min-[360px]:px-2 min-[360px]:text-[11px]"
            [class.text-brand-navy]="item.active"
            [class.dark:text-sky-400]="item.active"
            [class.text-slate-600]="!item.active"
            [class.dark:text-slate-400]="!item.active"
          >
            @switch (item.kind) {
              @case ('home') {
                <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M3 10.5 12 3l9 7.5" />
                  <path d="M5 9.5V21h14V9.5" />
                </svg>
              }
              @case ('section') {
                <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="3" />
                  <path d="M7 9h10M7 13h6" />
                </svg>
              }
              @case ('moves') {
                <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
                  <circle cx="7" cy="18" r="1.8" />
                  <circle cx="17" cy="18" r="1.8" />
                </svg>
              }
              @case ('help') {
                <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7" />
                  <circle cx="12" cy="17" r="0.6" fill="currentColor" />
                </svg>
              }
            }
            <span class="truncate">{{ item.label }}</span>
            @if (item.active) {
              <span class="h-0.5 w-6 rounded-full bg-brand-red" aria-hidden="true"></span>
            }
          </a>
        }
      </div>
    </nav>
  `,
})
export class BottomNav {
  private readonly router = inject(Router);
  protected readonly lang = inject(LanguageService);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url)
    ),
    { initialValue: this.router.url }
  );

  protected onItemClick(item: NavItem, event: Event): void {
    if (!item.active) return;
    event.preventDefault();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  protected readonly items = computed<readonly NavItem[]>(() => {
    const path = (this.url().split('?')[0] ?? '/').replace(/\/+$/, '') || '/';
    const isHome = path === '/';
    const isService = path.startsWith('/servicio');
    const isQuote = path.startsWith('/presupuesto');
    const isCheckout = path.startsWith('/cierre');
    const isMoves = path.startsWith('/mis-mudanzas');
    const isHelp = path.startsWith('/ayuda');
    const inFunnel = isHome || isService || isQuote || isCheckout;

    const middleLink = isService
      ? '/servicio'
      : isQuote
        ? '/presupuesto'
        : isCheckout
          ? '/cierre'
          : '/servicio';
    const middleLabel = isService
      ? this.lang.tr('nav.service')
      : isQuote
        ? this.lang.tr('nav.quote')
        : isCheckout
          ? this.lang.tr('nav.confirm')
          : this.lang.tr('nav.quote');

    return [
      { link: '/', label: this.lang.tr('nav.home'), active: isHome, kind: 'home' },
      {
        link: middleLink,
        label: middleLabel,
        active: inFunnel && !isHome,
        kind: 'section',
      },
      {
        link: '/mis-mudanzas',
        label: this.lang.tr('nav.myMoves'),
        active: isMoves,
        kind: 'moves',
      },
      { link: '/ayuda', label: this.lang.tr('nav.help'), active: isHelp, kind: 'help' },
    ];
  });
}
