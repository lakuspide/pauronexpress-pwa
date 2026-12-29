import { BUSINESS_PROFILE, buildGoogleReviewUrl } from './business.models';
import type { Expediente } from './expediente.models';
import { computePhotoRetentionExpiresAt } from './photo-retention';

/** Marks the service as finished and starts the 15-day photo retention clock. */
export function completeExpediente(
  expediente: Expediente,
  closedAtIso: string,
  hasIncident: boolean
): Expediente {
  return {
    ...expediente,
    status: 'servicio_finalizado',
    closedAtIso,
    hasIncident,
    photoRetentionExpiresAt: computePhotoRetentionExpiresAt(closedAtIso),
  };
}

/** Removes photo metadata once retention expired; the PX record itself is kept. */
export function clearExpedientePhotos(expediente: Expediente): Expediente {
  return { ...expediente, photos: [] };
}

/** Keys the one-tap review request to PX reference + customer identity. */
export function requestExpedienteReview(
  expediente: Expediente,
  requestedAtIso: string,
  googlePlaceId: string = BUSINESS_PROFILE.googlePlaceId
): Expediente {
  return {
    ...expediente,
    reviewRequest: {
      requestedAtIso,
      referenceCode: expediente.referenceCode,
      customerEmail: expediente.customer.email,
      customerName: expediente.customer.fullName,
      authUserId: expediente.authUserId,
      googlePlaceId: googlePlaceId || null,
    },
  };
}

/** One-tap Google review URL; falls back to Maps search without a Place ID. */
export function buildExpedienteReviewUrl(
  expediente: Expediente,
  googlePlaceId: string = BUSINESS_PROFILE.googlePlaceId
): string {
  return buildGoogleReviewUrl(expediente.reviewRequest?.googlePlaceId ?? googlePlaceId);
}
