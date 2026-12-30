import { Injectable, computed, inject, signal } from '@angular/core';
import {
  EXTRA_IDS,
  PROPERTY_TYPE_IDS,
  SERVICE_CATEGORY_IDS,
  getDefaultTravelDateIso,
  type BookingDraft,
  type CustomerDetails,
  type DatePreference,
  type ExtraId,
  type OfferRoute,
  type PropertyAccess,
  type PropertyType,
  type QuotePhoto,
  type RoutePlace,
  type ServiceCategory,
  type TimeWindow,
} from '../domain/trip.models';
import { sanitizePropertyAccess } from '../domain/property-access';
import {
  computeDisplacementEstimate,
  computeRouteStats,
  propertyTypesForCategory,
  roomsPresetForProperty,
  tierForCategory,
} from '../../shared/data/catalog.data';
import { PlaceCatalogService } from '../../shared/data/place-catalog.service';

export const DRAFT_STORAGE_KEY = 'pauronexpress_booking_v3';
export const LEGACY_DRAFT_STORAGE_KEY = 'pauronexpress_booking_v2';
export const DRAFT_SCHEMA_VERSION = 5;
/** v4 introduced nullable step-2 category/property selections; v5 adds access details. */
const CURRENT_STEP2_SHAPE_VERSION = 4;

interface StoredDraft extends BookingDraft {
  readonly schemaVersion: number;
}

function emptyCustomer(): CustomerDetails {
  return { fullName: '', phone: '', email: '' };
}

export function createInitialDraft(): BookingDraft {
  return {
    pickup: 'Barcelona',
    destination: '',
    originPlace: null,
    destinationPlace: null,
    serviceCategory: null,
    propertyType: null,
    originAccess: { floor: '', lift: null },
    destinationAccess: { floor: '', lift: null },
    tierId: 'mudanza-hogar',
    selectedExtras: [],
    roomsPresetId: 'piso-1-2',
    datePreference: 'esta-semana',
    customDate: getDefaultTravelDateIso(),
    timeWindow: 'manana',
    notes: '',
    photos: [],
    customer: emptyCustomer(),
  };
}

function isServiceCategory(value: unknown): value is ServiceCategory {
  return (
    typeof value === 'string' && (SERVICE_CATEGORY_IDS as readonly string[]).includes(value)
  );
}

function isPropertyType(value: unknown): value is PropertyType {
  return typeof value === 'string' && (PROPERTY_TYPE_IDS as readonly string[]).includes(value);
}

function deriveLegacyCategory(tierId: unknown): ServiceCategory {
  return tierId === 'mudanza-comercial' ? 'comercial' : 'hogar';
}

function deriveLegacyPropertyType(
  category: ServiceCategory,
  roomsPresetId: unknown
): PropertyType {
  if (category === 'comercial') return 'comercial';
  return roomsPresetId === 'piso-3-4' ? 'piso-grande' : 'piso-pequeno';
}

function sanitizeExtras(value: unknown): ExtraId[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<ExtraId>();
  for (const item of value) {
    if (typeof item === 'string' && (EXTRA_IDS as readonly string[]).includes(item)) {
      seen.add(item as ExtraId);
    }
  }
  return [...seen];
}

function sanitizePhotos(value: unknown): QuotePhoto[] {
  if (!Array.isArray(value)) return [];
  const photos: QuotePhoto[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Partial<QuotePhoto>;
    if (
      typeof p.id === 'string' &&
      typeof p.fileName === 'string' &&
      (p.mimeType === 'image/webp' || p.mimeType === 'image/jpeg') &&
      typeof p.width === 'number' &&
      typeof p.height === 'number' &&
      typeof p.bytes === 'number' &&
      typeof p.createdAtIso === 'string'
    ) {
      photos.push({
        id: p.id,
        fileName: p.fileName,
        mimeType: p.mimeType,
        width: p.width,
        height: p.height,
        bytes: p.bytes,
        createdAtIso: p.createdAtIso,
      });
    }
  }
  return photos;
}

function sanitizeCustomer(value: unknown): CustomerDetails {
  if (!value || typeof value !== 'object') return emptyCustomer();
  const c = value as Partial<CustomerDetails>;
  return {
    fullName: typeof c.fullName === 'string' ? c.fullName : '',
    phone: typeof c.phone === 'string' ? c.phone : '',
    email: typeof c.email === 'string' ? c.email : '',
  };
}

/**
 * Normalizes stored legacy v2 drafts and older v3 drafts into the current shape.
 * Unknown fields are ignored; invalid enums fall back to defaults. Current-shape
 * drafts keep null selections so mandatory step 2 choices remain enforceable
 * after reload. The origin is editable and defaults to Barcelona.
 */
export function migrateStoredDraft(raw: unknown): BookingDraft {
  const fallback = createInitialDraft();
  if (!raw || typeof raw !== 'object') return fallback;
  const parsed = raw as Partial<BookingDraft> & {
    schemaVersion?: number;
    datePreference?: string;
    timeWindow?: string;
  };

  const storedVersion = typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 0;
  const isCurrentShape = storedVersion >= CURRENT_STEP2_SHAPE_VERSION;
  const rawCategory = isServiceCategory(parsed.serviceCategory) ? parsed.serviceCategory : null;
  const rawPropertyType = isPropertyType(parsed.propertyType) ? parsed.propertyType : null;

  let serviceCategory: ServiceCategory | null;
  let propertyType: PropertyType | null;
  if (isCurrentShape) {
    serviceCategory = rawCategory;
    propertyType = rawPropertyType;
  } else {
    serviceCategory = rawCategory ?? deriveLegacyCategory(parsed.tierId);
    propertyType =
      rawPropertyType ?? deriveLegacyPropertyType(serviceCategory, parsed.roomsPresetId);
  }
  if (
    serviceCategory &&
    propertyType &&
    !propertyTypesForCategory(serviceCategory).includes(propertyType)
  ) {
    propertyType = null;
  }

  const datePreference: DatePreference =
    parsed.datePreference === 'elegir-fecha' || parsed.datePreference === 'urgente'
      ? parsed.datePreference
      : 'esta-semana';
  const timeWindow: TimeWindow = parsed.timeWindow === 'tarde' ? 'tarde' : 'manana';
  const validDate =
    typeof parsed.customDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(parsed.customDate) &&
    parsed.customDate >= getDefaultTravelDateIso()
      ? parsed.customDate
      : fallback.customDate;

  const pickup =
    typeof parsed.pickup === 'string' && parsed.pickup.trim().length > 0
      ? parsed.pickup
      : fallback.pickup;

  return {
    pickup,
    destination: typeof parsed.destination === 'string' ? parsed.destination : '',
    originPlace: parsed.originPlace ?? null,
    destinationPlace: parsed.destinationPlace ?? null,
    serviceCategory,
    propertyType,
    originAccess: sanitizePropertyAccess(parsed.originAccess),
    destinationAccess: sanitizePropertyAccess(parsed.destinationAccess),
    tierId: tierForCategory(serviceCategory),
    selectedExtras: sanitizeExtras(parsed.selectedExtras),
    roomsPresetId: roomsPresetForProperty(propertyType),
    datePreference,
    customDate: validDate,
    timeWindow,
    notes: typeof parsed.notes === 'string' ? parsed.notes : '',
    photos: sanitizePhotos(parsed.photos),
    customer: sanitizeCustomer(parsed.customer),
  };
}

@Injectable({ providedIn: 'root' })
export class TripDraftService {
  private readonly placeCatalog = inject(PlaceCatalogService);
  private readonly _draft = signal<BookingDraft>(this.loadDraft());
  private readonly _heroDismissed = signal<boolean>(false);

  readonly draft = this._draft.asReadonly();
  readonly heroDismissed = this._heroDismissed.asReadonly();

  readonly routeStats = computed(() => {
    const d = this._draft();
    const originPlace = d.originPlace ?? this.placeCatalog.resolve(d.pickup);
    const destinationPlace = d.destinationPlace ?? this.placeCatalog.resolve(d.destination);
    return computeRouteStats(d.pickup, d.destination, originPlace, destinationPlace);
  });

  readonly displacement = computed(() => computeDisplacementEstimate(this.routeStats()));
  readonly serviceConfigComplete = computed(() => {
    const d = this._draft();
    return (
      this.routeStats().hasValidRoute &&
      d.serviceCategory !== null &&
      d.propertyType !== null
    );
  });

  constructor() {
    const draft = this._draft();
    this.persist(draft);
    if (draft.destination.trim() || draft.pickup.trim() !== 'Barcelona') {
      void this.placeCatalog.ensureLoaded();
    }
  }

  private persist(draft: BookingDraft): void {
    try {
      const payload: StoredDraft = { ...draft, schemaVersion: DRAFT_SCHEMA_VERSION };
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  private updateDraft(mutator: (previous: BookingDraft) => BookingDraft): void {
    const next = mutator(this._draft());
    this._draft.set(next);
    this.persist(next);
  }

  private loadDraft(): BookingDraft {
    try {
      const current = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (current) return migrateStoredDraft(JSON.parse(current) as unknown);
      const legacy = window.localStorage.getItem(LEGACY_DRAFT_STORAGE_KEY);
      if (legacy) {
        const migrated = migrateStoredDraft(JSON.parse(legacy) as unknown);
        try {
          window.localStorage.setItem(
            DRAFT_STORAGE_KEY,
            JSON.stringify({ ...migrated, schemaVersion: DRAFT_SCHEMA_VERSION })
          );
          window.localStorage.removeItem(LEGACY_DRAFT_STORAGE_KEY);
        } catch {
          // Ignore migration write errors
        }
        return migrated;
      }
    } catch {
      // Corrupt or unavailable storage: fall back to a clean draft
    }
    return createInitialDraft();
  }

  dismissHero(): void {
    this._heroDismissed.set(true);
  }

  updateRoute(
    pickup: string,
    destination: string,
    originPlace: RoutePlace | null = this._draft().originPlace,
    destinationPlace: RoutePlace | null = this._draft().destinationPlace
  ): void {
    this.updateDraft((prev) => ({
      ...prev,
      pickup,
      destination,
      originPlace,
      destinationPlace,
    }));
  }

  selectServiceCategory(serviceCategory: ServiceCategory): void {
    this.updateDraft((prev) => {
      const keepProperty =
        prev.propertyType !== null &&
        propertyTypesForCategory(serviceCategory).includes(prev.propertyType);
      const propertyType = keepProperty ? prev.propertyType : null;
      return {
        ...prev,
        serviceCategory,
        propertyType,
        tierId: tierForCategory(serviceCategory),
        roomsPresetId: roomsPresetForProperty(propertyType),
      };
    });
  }

  selectPropertyType(propertyType: PropertyType): void {
    this.updateDraft((prev) => ({
      ...prev,
      propertyType,
      roomsPresetId: roomsPresetForProperty(propertyType),
    }));
  }

  setOriginAccess(access: PropertyAccess): void {
    this.updateDraft((prev) => ({
      ...prev,
      originAccess: sanitizePropertyAccess(access),
    }));
  }

  setDestinationAccess(access: PropertyAccess): void {
    this.updateDraft((prev) => ({
      ...prev,
      destinationAccess: sanitizePropertyAccess(access),
    }));
  }

  toggleExtra(extraId: ExtraId): void {
    this.updateDraft((prev) => ({
      ...prev,
      selectedExtras: prev.selectedExtras.includes(extraId)
        ? prev.selectedExtras.filter((id) => id !== extraId)
        : [...prev.selectedExtras, extraId],
    }));
  }

  setDatePreference(datePreference: DatePreference): void {
    this.updateDraft((prev) => ({ ...prev, datePreference }));
  }

  setCustomDate(customDate: string): void {
    this.updateDraft((prev) => ({ ...prev, customDate }));
  }

  setTimeWindow(timeWindow: TimeWindow): void {
    this.updateDraft((prev) => ({ ...prev, timeWindow }));
  }

  setNotes(notes: string): void {
    this.updateDraft((prev) => ({ ...prev, notes }));
  }

  setCustomer(customer: CustomerDetails): void {
    this.updateDraft((prev) => ({ ...prev, customer }));
  }

  addPhoto(photo: QuotePhoto): void {
    this.updateDraft((prev) => ({
      ...prev,
      photos: prev.photos.some((p) => p.id === photo.id) ? prev.photos : [...prev.photos, photo],
    }));
  }

  removePhoto(photoId: string): QuotePhoto | undefined {
    const removed = this._draft().photos.find((p) => p.id === photoId);
    if (!removed) return undefined;
    this.updateDraft((prev) => ({
      ...prev,
      photos: prev.photos.filter((p) => p.id !== photoId),
    }));
    return removed;
  }

  applyOffer(offer: OfferRoute): void {
    this.updateDraft((prev) => ({
      ...prev,
      pickup: 'Barcelona',
      destination: offer.destinationPlace.label,
      originPlace: null,
      destinationPlace: offer.destinationPlace,
    }));
  }

  reset(): void {
    const next = createInitialDraft();
    this._draft.set(next);
    this.persist(next);
  }
}
