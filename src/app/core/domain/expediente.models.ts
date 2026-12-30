import type {
  CustomerDetails,
  DatePreference,
  ExtraId,
  PropertyAccess,
  PropertyType,
  QuotePhoto,
  RoomPresetId,
  ServiceCategory,
  TierId,
  TimeWindow,
} from './trip.models';

export const EXPEDIENTE_STATUSES = ['presupuesto_guardado', 'servicio_finalizado'] as const;
export type ExpedienteStatus = (typeof EXPEDIENTE_STATUSES)[number];

export const QUOTE_REFERENCE_PATTERN = /^PX-\d{4}$/;

export interface ReviewRequest {
  readonly requestedAtIso: string;
  readonly referenceCode: string;
  readonly customerEmail: string;
  readonly customerName: string;
  readonly authUserId: string | null;
  readonly googlePlaceId: string | null;
}

/**
 * Saved quote / service record. It survives photo deletion and is the key for
 * WhatsApp, PWA history and the post-service review request.
 */
export interface Expediente {
  readonly referenceCode: string;
  readonly status: ExpedienteStatus;
  readonly createdAtIso: string;
  /** Oriented displacement estimate only; null when it must be quoted in direct contact. */
  readonly estimatedPriceEur: number | null;
  readonly pickup: string;
  readonly destination: string;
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
  readonly customer: CustomerDetails;
  readonly photos: readonly QuotePhoto[];
  readonly authUserId: string | null;
  readonly closedAtIso: string | null;
  readonly photoRetentionExpiresAt: string | null;
  readonly hasIncident: boolean;
  readonly reviewRequest: ReviewRequest | null;
}

export type NewExpedienteInput = Omit<
  Expediente,
  'referenceCode' | 'createdAtIso' | 'reviewRequest'
>;
