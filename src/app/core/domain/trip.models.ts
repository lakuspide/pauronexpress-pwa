export const TIER_IDS = [
  'porte-express',
  'mudanza-hogar',
  'integral-vip',
  'mudanza-comercial',
] as const;
export type TierId = (typeof TIER_IDS)[number];

export const EXTRA_IDS = [
  'montaje',
  'pintura',
  'reformas',
  'embalaje',
  'logistica-comercial',
  'plataforma-elevadora',
] as const;
export type ExtraId = (typeof EXTRA_IDS)[number];

export const ROOM_PRESET_IDS = ['piso-1-2', 'piso-3-4'] as const;
export type RoomPresetId = (typeof ROOM_PRESET_IDS)[number];

export const SERVICE_CATEGORY_IDS = ['hogar', 'comercial'] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORY_IDS)[number];

export const PROPERTY_TYPE_IDS = [
  'piso-pequeno',
  'piso-mediano',
  'piso-grande',
  'chalet',
  'comercial',
] as const;
export type PropertyType = (typeof PROPERTY_TYPE_IDS)[number];

export const LIFT_MODES = ['con-ascensor', 'sin-ascensor', 'ascensor-pequeno'] as const;
export type LiftMode = (typeof LIFT_MODES)[number];

export interface PropertyAccess {
  readonly floor: string;
  readonly lift: LiftMode | null;
}

export type DatePreference = 'esta-semana' | 'elegir-fecha' | 'urgente';
export type TimeWindow = 'manana' | 'tarde';
export type TariffZoneId = 'catalunya' | 'zona-1' | 'zona-2' | 'insular-1';
export type OfferFilterId = 'all' | 'peninsula' | 'baleares' | 'comercial';

export interface RoutePlace {
  readonly id: string;
  readonly name: string;
  readonly label: string;
  readonly province: string;
  readonly region: 'peninsula' | 'baleares';
  readonly x: number;
  readonly y: number;
  readonly lat: number;
  readonly lon: number;
}

export interface ExtraServiceDef {
  readonly id: ExtraId;
  readonly name: string;
  readonly shortTag: string;
  readonly subtitle: string;
}

export interface RoomPresetDef {
  readonly id: RoomPresetId;
  readonly volumeM3: number;
}

export interface PropertyTypeDef {
  readonly id: PropertyType;
  readonly roomsPresetId: RoomPresetId;
  readonly icon: 'apartment' | 'home' | 'building';
}

export interface OfferRoute {
  readonly id: string;
  readonly routeTitle: string;
  readonly areaSubtitle: string;
  readonly badgeText: string;
  readonly transitInfo: string;
  readonly requiresFerry: boolean;
  readonly categories: readonly Exclude<OfferFilterId, 'all'>[];
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imageWidth: number;
  readonly imageHeight: number;
  readonly destinationPlace: RoutePlace;
}

export interface CustomerReview {
  readonly id: string;
  readonly author: string;
  readonly badge: string;
  readonly rating: number;
  readonly comment: string;
}

export interface RouteStats {
  readonly hasOrigin: boolean;
  readonly hasDestination: boolean;
  readonly hasValidRoute: boolean;
  readonly originLabel: string;
  readonly destinationLabel: string;
  readonly origin: RoutePlace | null;
  readonly dest: RoutePlace | null;
  readonly distanceKm: number | null;
  readonly requiresFerry: boolean;
  readonly tariffZone: TariffZoneId | null;
  readonly hasUnsupportedCanarias: boolean;
}

export interface CustomerDetails {
  readonly fullName: string;
  readonly phone: string;
  readonly email: string;
}

/** Lightweight metadata only. Image bytes live in IndexedDB through PhotoStoragePort. */
export interface QuotePhoto {
  readonly id: string;
  readonly fileName: string;
  readonly mimeType: 'image/webp' | 'image/jpeg';
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly createdAtIso: string;
}

export interface BookingDraft {
  readonly pickup: string;
  readonly destination: string;
  readonly originPlace: RoutePlace | null;
  readonly destinationPlace: RoutePlace | null;
  readonly serviceCategory: ServiceCategory | null;
  readonly propertyType: PropertyType | null;
  readonly originAccess: PropertyAccess;
  readonly destinationAccess: PropertyAccess;
  readonly tierId: TierId;
  readonly selectedExtras: readonly ExtraId[];
  readonly roomsPresetId: RoomPresetId;
  readonly datePreference: DatePreference;
  readonly customDate: string;
  readonly timeWindow: TimeWindow;
  readonly notes: string;
  readonly photos: readonly QuotePhoto[];
  readonly customer: CustomerDetails;
}

/**
 * Oriented displacement estimate only. It is never a closed quote: the rest of
 * the service is always quoted through direct contact.
 */
export interface DisplacementEstimate {
  readonly distanceKm: number | null;
  readonly tariffZone: TariffZoneId | null;
  readonly ratePerKm: number | null;
  readonly roundTrip: boolean;
  readonly amountEur: number | null;
  readonly requiresContact: boolean;
  readonly requiresFerry: boolean;
}

export interface AuthUser {
  readonly id: string;
  readonly displayName: string;
  readonly email: string;
  readonly provider: 'google';
}

export interface QuoteSubmissionResult {
  readonly referenceCode: string;
  readonly estimatedPriceEur: number | null;
  readonly createdAtIso: string;
  readonly channel: 'mock-ready' | 'insforge';
}

export const FEATURED_REVIEWS_URL =
  'https://www.google.com/maps/search/?api=1&query=PAURONEXPRESS';

export const CONTACT_PHONE_DISPLAY = '634 13 97 82';
export const CONTACT_PHONE_DIGITS = '34634139782';
export const CONTACT_PHONE_TEL = `tel:+${CONTACT_PHONE_DIGITS}`;
export const CONTACT_EMAIL = 'pauronexpress.teixeira@gmail.com';

export function getDefaultTravelDateIso(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const day = String(tomorrow.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatEurEs(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  return new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
    useGrouping: true,
  }).format(rounded);
}
