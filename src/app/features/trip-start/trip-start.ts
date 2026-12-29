import { NgOptimizedImage } from '@angular/common';
import { Component, inject, signal, type OnDestroy, type OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FEATURED_REVIEWS_URL, getDefaultTravelDateIso } from '../../core/domain/trip.models';
import type {
  DatePreference,
  OfferRoute,
  RoutePlace,
  TimeWindow,
} from '../../core/domain/trip.models';
import { LanguageService } from '../../core/i18n/language.service';
import { ThemeService } from '../../core/services/theme.service';
import { TripDraftService } from '../../core/services/trip-draft.service';
import { TruckAudioService } from '../../core/services/truck-audio.service';
import { CUSTOMER_REVIEWS, OFFER_ROUTES } from '../../shared/data/catalog.data';
import { RouteSearchBox } from '../../shared/ui/route-search-box';
import { SpainRouteMap } from '../../shared/ui/spain-route-map';

@Component({
  selector: 'app-trip-start',
  imports: [NgOptimizedImage, RouteSearchBox, SpainRouteMap],
  templateUrl: './trip-start.html',
})
export class TripStart implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  protected readonly draftService = inject(TripDraftService);
  protected readonly audio = inject(TruckAudioService);
  protected readonly theme = inject(ThemeService);
  protected readonly lang = inject(LanguageService);

  protected readonly reviews = CUSTOMER_REVIEWS;
  protected readonly routeImages = OFFER_ROUTES;
  protected readonly reviewsUrl = FEATURED_REVIEWS_URL;
  protected readonly minDateIso = getDefaultTravelDateIso();
  protected readonly datePreferences: readonly DatePreference[] = [
    'esta-semana',
    'elegir-fecha',
    'urgente',
  ];
  protected readonly timeWindows: readonly TimeWindow[] = ['manana', 'tarde'];

  protected readonly heroClosing = signal<boolean>(false);
  protected readonly routeAttempted = signal<boolean>(false);

  private touchStartY: number | null = null;
  private closeTimer: number | null = null;
  private readonly onKeyDown = (e: KeyboardEvent) => {
    if (
      !this.draftService.heroDismissed() &&
      (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'Escape')
    ) {
      this.dismissHero();
    }
  };

  ngOnInit(): void {
    window.addEventListener('keydown', this.onKeyDown);
    this.lockBodyScroll();
  }

  ngOnDestroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    if (this.closeTimer !== null) {
      window.clearTimeout(this.closeTimer);
    }
    this.unlockBodyScroll();
  }

  private lockBodyScroll(): void {
    if (!this.draftService.heroDismissed()) {
      document.body.style.overflow = 'hidden';
    }
  }

  private unlockBodyScroll(): void {
    document.body.style.overflow = '';
  }

  protected dismissHero(): void {
    if (this.draftService.heroDismissed() || this.heroClosing()) return;
    this.heroClosing.set(true);
    this.closeTimer = window.setTimeout(() => {
      this.draftService.dismissHero();
      this.unlockBodyScroll();
      this.heroClosing.set(false);
    }, 620);
  }

  protected onHeroWheel(e: WheelEvent): void {
    if (e.deltaY > 18) this.dismissHero();
  }

  protected onHeroTouchStart(e: TouchEvent): void {
    this.touchStartY = e.touches[0]?.clientY ?? null;
  }

  protected onHeroTouchEnd(e: TouchEvent): void {
    if (this.touchStartY === null) return;
    const endY = e.changedTouches[0]?.clientY ?? this.touchStartY;
    const delta = this.touchStartY - endY;
    this.touchStartY = null;
    if (delta > 32) this.dismissHero();
  }

  protected onRouteChange(payload: {
    pickup: string;
    destination: string;
    originPlace?: RoutePlace | null;
    destinationPlace?: RoutePlace | null;
  }): void {
    this.draftService.updateRoute(
      payload.pickup,
      payload.destination,
      payload.originPlace === undefined ? this.draftService.draft().originPlace : payload.originPlace,
      payload.destinationPlace === undefined
        ? this.draftService.draft().destinationPlace
        : payload.destinationPlace
    );
  }

  protected datePreferenceLabel(pref: DatePreference): string {
    if (pref === 'elegir-fecha') return this.lang.tr('date.pick');
    if (pref === 'urgente') return this.lang.tr('date.urgent');
    return this.lang.tr('date.thisWeek');
  }

  protected setDatePref(pref: DatePreference): void {
    this.audio.playToggle(true);
    this.draftService.setDatePreference(pref);
  }

  protected onCustomDateChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.draftService.setCustomDate(value);
  }

  protected setTimeWindow(tw: TimeWindow): void {
    this.audio.playToggle(true);
    this.draftService.setTimeWindow(tw);
  }

  protected useRouteExample(offer: OfferRoute): void {
    this.audio.unlock();
    this.audio.playSuccess();
    this.draftService.applyOffer(offer);
    this.routeAttempted.set(false);
    const form = document.getElementById('home-quote-form');
    if (form && typeof form.scrollIntoView === 'function') {
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  protected continueToService(): void {
    this.audio.unlock();
    this.routeAttempted.set(true);
    if (!this.draftService.routeStats().hasValidRoute) {
      this.audio.playClick();
      this.revealMissingInput();
      return;
    }
    this.audio.playSuccess();
    void this.router.navigateByUrl('/servicio');
  }

  private revealMissingInput(delayMs = 220): void {
    const missingOrigin = !this.draftService.draft().pickup.trim();
    const el = document.getElementById(
      missingOrigin ? 'home-origin-input' : 'home-destination-input'
    );
    if (!el) return;
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => el.focus({ preventScroll: true }), delayMs);
  }
}
