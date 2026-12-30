import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { formatPropertyAccess } from '../../core/domain/property-access';
import type { PropertyAccess } from '../../core/domain/trip.models';
import { LanguageService } from '../../core/i18n/language.service';
import { TripDraftService } from '../../core/services/trip-draft.service';
import { TruckAudioService } from '../../core/services/truck-audio.service';
import {
  resolvePropertyType,
  resolveServiceCategory,
} from '../../shared/data/catalog.data';

@Component({
  selector: 'app-quote-config',
  imports: [RouterLink],
  templateUrl: './quote-config.html',
})
export class QuoteConfig {
  private readonly router = inject(Router);
  protected readonly draftService = inject(TripDraftService);
  protected readonly audio = inject(TruckAudioService);
  protected readonly lang = inject(LanguageService);

  protected readonly categoryLabel = computed(() => {
    const d = this.draftService.draft();
    const category = resolveServiceCategory(d.serviceCategory, d.tierId);
    return this.lang.tr(`serviceCategory.${category}`);
  });

  protected readonly propertyLabel = computed(() => {
    const d = this.draftService.draft();
    const category = resolveServiceCategory(d.serviceCategory, d.tierId);
    const propertyType = resolvePropertyType(d.propertyType, d.roomsPresetId, category);
    return this.lang.tr(`propertyType.${propertyType}`);
  });

  protected readonly dateLabel = computed(() => {
    const d = this.draftService.draft();
    const base =
      d.datePreference === 'urgente'
        ? this.lang.tr('date.urgent')
        : d.datePreference === 'elegir-fecha'
          ? d.customDate
          : this.lang.tr('date.thisWeek');
    const windowLabel =
      d.timeWindow === 'tarde' ? this.lang.tr('date.afternoon') : this.lang.tr('date.morning');
    return `${base} · ${windowLabel}`;
  });

  protected readonly modeLabel = computed(() =>
    this.draftService.displacement().roundTrip
      ? this.lang.tr('step3.roundTrip')
      : this.lang.tr('step3.oneWay')
  );

  protected readonly originAccessLabel = computed(() =>
    this.accessLabel(this.draftService.draft().originAccess)
  );

  protected readonly destinationAccessLabel = computed(() =>
    this.accessLabel(this.draftService.draft().destinationAccess)
  );

  private accessLabel(access: PropertyAccess): string {
    return formatPropertyAccess(
      access,
      (lift) => this.lang.tr(`access.lift.${lift}`),
      this.lang.tr('access.unspecified')
    );
  }

  protected continueToCheckout(): void {
    this.audio.unlock();
    if (!this.draftService.serviceConfigComplete()) {
      this.audio.playClick();
      return;
    }
    this.audio.playSuccess();
    void this.router.navigateByUrl('/cierre');
  }
}
