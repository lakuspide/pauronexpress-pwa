import { Injectable, InjectionToken } from '@angular/core';
import type { NewExpedienteInput } from '../../core/domain/expediente.models';
import type {
  AuthUser,
  BookingDraft,
  CustomerReview,
  DisplacementEstimate,
  OfferRoute,
  QuoteSubmissionResult,
  RouteStats,
} from '../../core/domain/trip.models';
import { CUSTOMER_REVIEWS, OFFER_ROUTES, computeDisplacementEstimate } from './catalog.data';
import {
  toPhotoMetaDto,
  type InsforgePriceLineDto,
  type InsforgePropertyAccessDto,
  type InsforgeQuoteRequestDto,
  type InsforgeQuoteResponseDto,
} from './quote.dto';

function toPropertyAccessDto(access: BookingDraft['originAccess']): InsforgePropertyAccessDto {
  return { floor: access.floor.trim(), lift: access.lift };
}

function displacementDetail(displacement: DisplacementEstimate): string {
  if (displacement.requiresContact) return 'ferry-contact';
  const rate = displacement.ratePerKm ?? 0;
  return `${rate} EUR/km ${displacement.roundTrip ? 'round trip' : 'one way'}`;
}

export function toInsforgeQuoteDto(
  draft: BookingDraft,
  stats: RouteStats,
  displacement: DisplacementEstimate = computeDisplacementEstimate(stats),
  user: AuthUser | null,
  clientReference: string
): InsforgeQuoteRequestDto {
  const priceLines: InsforgePriceLineDto[] =
    displacement.amountEur === null
      ? []
      : [
          {
            key: 'displacement',
            amount_eur: displacement.amountEur,
            detail: displacementDetail(displacement),
          },
        ];
  return {
    schema_version: 2,
    client_reference: clientReference,
    pickup_text: draft.pickup.trim(),
    destination_text: draft.destination.trim(),
    service_category: draft.serviceCategory,
    property_type: draft.propertyType,
    origin_access: toPropertyAccessDto(draft.originAccess),
    destination_access: toPropertyAccessDto(draft.destinationAccess),
    tier_id: draft.tierId,
    selected_extra_ids: [...draft.selectedExtras],
    rooms_preset_id: draft.roomsPresetId,
    date_preference: draft.datePreference,
    custom_date: draft.customDate,
    time_window: draft.timeWindow,
    distance_km: stats.distanceKm,
    tariff_zone: stats.tariffZone,
    requires_ferry: stats.requiresFerry,
    estimated_price_eur: displacement.amountEur,
    price_lines: priceLines,
    notes: draft.notes.trim(),
    customer: {
      full_name: draft.customer.fullName.trim(),
      phone: draft.customer.phone.trim(),
      email: draft.customer.email.trim(),
    },
    photos: draft.photos.map(toPhotoMetaDto),
    auth_user_id: user?.id ?? null,
  };
}

export function toNewExpedienteInput(
  draft: BookingDraft,
  displacement: DisplacementEstimate,
  user: AuthUser | null
): NewExpedienteInput {
  return {
    status: 'presupuesto_guardado',
    estimatedPriceEur: displacement.amountEur,
    pickup: draft.pickup.trim(),
    destination: draft.destination.trim(),
    serviceCategory: draft.serviceCategory,
    propertyType: draft.propertyType,
    originAccess: { ...draft.originAccess, floor: draft.originAccess.floor.trim() },
    destinationAccess: {
      ...draft.destinationAccess,
      floor: draft.destinationAccess.floor.trim(),
    },
    tierId: draft.tierId,
    selectedExtras: [...draft.selectedExtras],
    roomsPresetId: draft.roomsPresetId,
    datePreference: draft.datePreference,
    customDate: draft.customDate,
    timeWindow: draft.timeWindow,
    customer: {
      fullName: draft.customer.fullName.trim(),
      phone: draft.customer.phone.trim(),
      email: draft.customer.email.trim(),
    },
    photos: draft.photos.map((p) => ({ ...p })),
    authUserId: user?.id ?? null,
    closedAtIso: null,
    photoRetentionExpiresAt: null,
    hasIncident: false,
  };
}

export interface QuoteRepositoryPort {
  listOffers(): Promise<readonly OfferRoute[]>;
  listReviews(): Promise<readonly CustomerReview[]>;
  submitQuote(payload: InsforgeQuoteRequestDto): Promise<QuoteSubmissionResult>;
}

export const QUOTE_REPOSITORY = new InjectionToken<QuoteRepositoryPort>('QUOTE_REPOSITORY');

@Injectable({ providedIn: 'root' })
export class MockQuoteRepository implements QuoteRepositoryPort {
  async listOffers(): Promise<readonly OfferRoute[]> {
    return OFFER_ROUTES;
  }

  async listReviews(): Promise<readonly CustomerReview[]> {
    return CUSTOMER_REVIEWS;
  }

  async submitQuote(payload: InsforgeQuoteRequestDto): Promise<QuoteSubmissionResult> {
    await new Promise<void>((resolve) => setTimeout(resolve, 260));
    const dto: InsforgeQuoteResponseDto = {
      reference_code: payload.client_reference,
      estimated_price_eur: payload.estimated_price_eur,
      created_at: new Date().toISOString(),
    };
    return {
      referenceCode: dto.reference_code,
      estimatedPriceEur: dto.estimated_price_eur,
      createdAtIso: dto.created_at,
      channel: 'mock-ready',
    };
  }
}
