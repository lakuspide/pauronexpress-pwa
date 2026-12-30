import { Component, inject, signal, type OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BUSINESS_PROFILE } from '../../core/domain/business.models';
import type { Expediente } from '../../core/domain/expediente.models';
import { formatPropertyAccess } from '../../core/domain/property-access';
import type { PropertyAccess } from '../../core/domain/trip.models';
import {
  buildExpedienteReviewUrl,
  clearExpedientePhotos,
  completeExpediente,
  requestExpedienteReview,
} from '../../core/domain/expediente-lifecycle';
import { shouldPurgePhotos } from '../../core/domain/photo-retention';
import { LanguageService } from '../../core/i18n/language.service';
import { EXPEDIENTE_REPOSITORY } from '../../core/ports/expediente-repository.port';
import { PHOTO_STORAGE } from '../../core/ports/photo-storage.port';
import { TruckAudioService } from '../../core/services/truck-audio.service';
import { WhatsAppService } from '../../core/services/whatsapp.service';
import {
  EXTRA_SERVICES,
  resolvePropertyType,
  resolveServiceCategory,
} from '../../shared/data/catalog.data';

@Component({
  selector: 'app-my-moves',
  imports: [RouterLink],
  templateUrl: './my-moves.html',
})
export class MyMoves implements OnInit {
  private readonly repo = inject(EXPEDIENTE_REPOSITORY);
  private readonly photoStorage = inject(PHOTO_STORAGE);
  private readonly whatsapp = inject(WhatsAppService);
  protected readonly audio = inject(TruckAudioService);
  protected readonly lang = inject(LanguageService);

  protected readonly expedientes = signal<readonly Expediente[]>([]);
  protected readonly loading = signal<boolean>(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly updateError = signal<string | null>(null);
  protected readonly incidentRefs = signal<ReadonlySet<string>>(new Set());
  protected readonly reviewRequestedRefs = signal<ReadonlySet<string>>(new Set());

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      const list = await this.repo.list();
      const nowIso = new Date().toISOString();
      const result: Expediente[] = [];
      for (const expediente of list) {
        if (shouldPurgePhotos(expediente, nowIso)) {
          await this.photoStorage.deleteMany(expediente.photos.map((p) => p.id));
          const cleaned = clearExpedientePhotos(expediente);
          await this.repo.update(cleaned);
          result.push(cleaned);
        } else {
          result.push(expediente);
        }
      }
      this.expedientes.set(result);
    } catch {
      this.loadError.set(this.lang.tr('moves.loadError'));
    } finally {
      this.loading.set(false);
    }
  }

  protected isIncidentMarked(referenceCode: string): boolean {
    return this.incidentRefs().has(referenceCode);
  }

  protected toggleIncident(referenceCode: string): void {
    const next = new Set(this.incidentRefs());
    if (next.has(referenceCode)) next.delete(referenceCode);
    else next.add(referenceCode);
    this.incidentRefs.set(next);
  }

  protected async markFinished(expediente: Expediente): Promise<void> {
    this.updateError.set(null);
    try {
      const updated = completeExpediente(
        expediente,
        new Date().toISOString(),
        this.isIncidentMarked(expediente.referenceCode)
      );
      await this.repo.update(updated);
      this.replace(updated);
      this.audio.playSuccess();
    } catch {
      this.updateError.set(this.lang.tr('moves.updateError'));
    }
  }

  protected onWhatsAppClick(event: Event, expediente: Expediente): void {
    event.preventDefault();
    this.audio.playClick();
    this.whatsapp.openSummary(expediente, this.lang.language());
  }

  protected reviewUrl(expediente: Expediente): string {
    return buildExpedienteReviewUrl(expediente);
  }

  protected async onReviewClick(event: Event, expediente: Expediente): Promise<void> {
    event.preventDefault();
    const url = this.reviewUrl(expediente);
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    const updated = requestExpedienteReview(expediente, new Date().toISOString());
    try {
      await this.repo.update(updated);
      this.replace(updated);
      const next = new Set(this.reviewRequestedRefs());
      next.add(expediente.referenceCode);
      this.reviewRequestedRefs.set(next);
      this.audio.playSuccess();
    } catch {
      this.updateError.set(this.lang.tr('moves.updateError'));
    }
  }

  protected whatsappUrl(expediente: Expediente): string {
    return this.whatsapp.buildUrl(expediente, this.lang.language());
  }

  protected categoryLabel(expediente: Expediente): string {
    const category = resolveServiceCategory(expediente.serviceCategory, expediente.tierId);
    return this.lang.tr(`serviceCategory.${category}`);
  }

  protected propertyLabel(expediente: Expediente): string {
    const category = resolveServiceCategory(expediente.serviceCategory, expediente.tierId);
    const propertyType = resolvePropertyType(
      expediente.propertyType,
      expediente.roomsPresetId,
      category
    );
    return this.lang.tr(`propertyType.${propertyType}`);
  }

  protected accessLabel(access: PropertyAccess): string {
    return formatPropertyAccess(
      access,
      (lift) => this.lang.tr(`access.lift.${lift}`),
      this.lang.tr('access.unspecified')
    );
  }

  protected extrasLabel(expediente: Expediente): string {
    if (expediente.selectedExtras.length === 0) return this.lang.tr('whatsapp.none');
    return expediente.selectedExtras
      .map((id) => {
        const extra = EXTRA_SERVICES.find((e) => e.id === id);
        return extra ? this.lang.tr(`extra.${extra.id}`) : id;
      })
      .join(', ');
  }

  protected dateLabel(expediente: Expediente): string {
    const base =
      expediente.datePreference === 'urgente'
        ? this.lang.tr('date.urgent')
        : expediente.datePreference === 'elegir-fecha'
          ? expediente.customDate
          : this.lang.tr('date.thisWeek');
    const windowLabel =
      expediente.timeWindow === 'tarde'
        ? this.lang.tr('date.afternoon')
        : this.lang.tr('date.morning');
    return `${base} · ${windowLabel}`;
  }

  protected routeLabel(expediente: Expediente): string {
    return expediente.pickup && expediente.destination
      ? `${expediente.pickup} → ${expediente.destination}`
      : this.lang.tr('moves.routePending');
  }

  protected createdAtLabel(iso: string): string {
    return this.formatDate(iso);
  }

  protected expiryLabel(iso: string | null): string {
    return iso ? this.formatDate(iso) : '';
  }

  protected hasPlaceId(): boolean {
    return BUSINESS_PROFILE.googlePlaceId.trim().length > 0;
  }

  private formatDate(iso: string): string {
    const locale =
      this.lang.language() === 'ca' ? 'ca-ES' : this.lang.language() === 'en' ? 'en-GB' : 'es-ES';
    try {
      return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  }

  private replace(updated: Expediente): void {
    this.expedientes.update((list) =>
      list.map((e) => (e.referenceCode === updated.referenceCode ? updated : e))
    );
  }
}
