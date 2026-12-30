import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  SERVICE_CATEGORY_IDS,
  type ExtraId,
  type PropertyAccess,
  type PropertyType,
  type QuotePhoto,
  type ServiceCategory,
} from '../../core/domain/trip.models';
import { LanguageService } from '../../core/i18n/language.service';
import { PHOTO_STORAGE } from '../../core/ports/photo-storage.port';
import {
  PhotoCompressionService,
  isAcceptedImageFile,
} from '../../core/services/photo-compression.service';
import { TripDraftService } from '../../core/services/trip-draft.service';
import { TruckAudioService } from '../../core/services/truck-audio.service';
import {
  EXTRA_SERVICES,
  PROPERTY_TYPES,
  propertyTypesForCategory,
} from '../../shared/data/catalog.data';
import { AccessPointEditor } from '../../shared/ui/access-point-editor';

function createPhotoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `photo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

@Component({
  selector: 'app-service-config',
  imports: [RouterLink, AccessPointEditor],
  templateUrl: './service-config.html',
})
export class ServiceConfig {
  private readonly router = inject(Router);
  private readonly compression = inject(PhotoCompressionService);
  private readonly photoStorage = inject(PHOTO_STORAGE);
  protected readonly draftService = inject(TripDraftService);
  protected readonly audio = inject(TruckAudioService);
  protected readonly lang = inject(LanguageService);

  protected readonly categories = SERVICE_CATEGORY_IDS;
  protected readonly extras = EXTRA_SERVICES;
  protected readonly processingPhotos = signal<boolean>(false);
  protected readonly photoError = signal<string | null>(null);

  protected readonly photos = computed(() => this.draftService.draft().photos);
  protected readonly propertyOptions = computed(() => {
    const allowed = propertyTypesForCategory(this.draftService.draft().serviceCategory);
    return PROPERTY_TYPES.filter((option) => allowed.includes(option.id));
  });

  protected categoryName(id: ServiceCategory): string {
    return this.lang.tr(`serviceCategory.${id}`);
  }

  protected categoryDesc(id: ServiceCategory): string {
    return this.lang.tr(`serviceCategory.${id}.desc`);
  }

  protected propertyName(id: PropertyType): string {
    return this.lang.tr(`propertyType.${id}`);
  }

  protected propertyDesc(id: PropertyType): string {
    return this.lang.tr(`propertyType.${id}.desc`);
  }

  protected propertyIcon(icon: 'apartment' | 'home' | 'building'): string {
    if (icon === 'building') return '🏢';
    if (icon === 'home') return '🏡';
    return '🏠';
  }

  protected extraName(id: ExtraId): string {
    return this.lang.tr(`extra.${id}`);
  }

  protected extraSubtitle(id: ExtraId): string {
    return this.lang.tr(`extra.${id}.subtitle`);
  }

  protected selectCategory(id: ServiceCategory): void {
    this.audio.playToggle(true);
    this.draftService.selectServiceCategory(id);
  }

  protected selectProperty(id: PropertyType): void {
    this.audio.playToggle(true);
    this.draftService.selectPropertyType(id);
  }

  protected setOriginAccess(access: PropertyAccess): void {
    this.draftService.setOriginAccess(access);
  }

  protected setDestinationAccess(access: PropertyAccess): void {
    this.draftService.setDestinationAccess(access);
  }

  protected isExtraActive(id: ExtraId): boolean {
    return this.draftService.draft().selectedExtras.includes(id);
  }

  protected toggleExtra(id: ExtraId): void {
    const active = this.isExtraActive(id);
    this.audio.playToggle(!active);
    this.draftService.toggleExtra(id);
  }

  protected async onPhotosSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length === 0) return;

    this.photoError.set(null);
    this.processingPhotos.set(true);
    try {
      for (const file of files) {
        if (!isAcceptedImageFile(file) || file.type.startsWith('video/')) {
          this.photoError.set(this.lang.tr('step2.photosTypeError'));
          continue;
        }
        try {
          const compressed = await this.compression.compress(file);
          const id = createPhotoId();
          await this.photoStorage.put(id, compressed.blob);
          const meta: QuotePhoto = {
            id,
            fileName: file.name || 'foto',
            mimeType: compressed.mimeType,
            width: compressed.width,
            height: compressed.height,
            bytes: compressed.blob.size,
            createdAtIso: new Date().toISOString(),
          };
          this.draftService.addPhoto(meta);
        } catch {
          this.photoError.set(this.lang.tr('photos.readError'));
        }
      }
    } finally {
      this.processingPhotos.set(false);
    }
  }

  protected async removePhoto(id: string): Promise<void> {
    this.audio.playClick();
    const removed = this.draftService.removePhoto(id);
    if (removed) {
      await this.photoStorage.delete(removed.id);
    }
  }

  protected goToQuote(): void {
    this.audio.unlock();
    if (!this.draftService.serviceConfigComplete()) {
      this.audio.playClick();
      return;
    }
    this.audio.playSuccess();
    void this.router.navigateByUrl('/presupuesto');
  }
}
