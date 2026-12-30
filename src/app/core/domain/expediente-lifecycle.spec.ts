import { describe, expect, it } from 'vitest';
import type { Expediente } from './expediente.models';
import {
  buildExpedienteReviewUrl,
  clearExpedientePhotos,
  completeExpediente,
  requestExpedienteReview,
} from './expediente-lifecycle';
import {
  PHOTO_RETENTION_DAYS,
  computePhotoRetentionExpiresAt,
  shouldPurgePhotos,
} from './photo-retention';

function baseExpediente(overrides: Partial<Expediente> = {}): Expediente {
  return {
    referenceCode: 'PX-1234',
    status: 'presupuesto_guardado',
    createdAtIso: '2026-12-01T09:00:00.000Z',
    estimatedPriceEur: 981.18,
    pickup: 'Barcelona',
    destination: 'Madrid',
    serviceCategory: 'hogar',
    propertyType: 'piso-pequeno',
    originAccess: { floor: '3º', lift: 'con-ascensor' },
    destinationAccess: { floor: 'Bajo', lift: 'sin-ascensor' },
    tierId: 'mudanza-hogar',
    selectedExtras: [],
    roomsPresetId: 'piso-1-2',
    datePreference: 'esta-semana',
    customDate: '2026-12-29',
    timeWindow: 'manana',
    customer: { fullName: 'Laura García', phone: '600123456', email: 'laura@example.com' },
    photos: [
      {
        id: 'photo-1',
        fileName: 'salon.jpg',
        mimeType: 'image/jpeg',
        width: 1280,
        height: 720,
        bytes: 100000,
        createdAtIso: '2026-12-01T09:05:00.000Z',
      },
    ],
    authUserId: null,
    closedAtIso: null,
    photoRetentionExpiresAt: null,
    hasIncident: false,
    reviewRequest: null,
    ...overrides,
  };
}

describe('photo retention (15 days after service close)', () => {
  it('computes exactly 15 days after closure', () => {
    expect(PHOTO_RETENTION_DAYS).toBe(15);
    expect(computePhotoRetentionExpiresAt('2026-12-01T10:00:00.000Z')).toBe(
      '2026-12-16T10:00:00.000Z'
    );
  });

  it('purges photos after the retention window unless there is an incident', () => {
    const closed = completeExpediente(baseExpediente(), '2026-12-01T10:00:00.000Z', false);
    expect(closed.status).toBe('servicio_finalizado');
    expect(closed.closedAtIso).toBe('2026-12-01T10:00:00.000Z');
    expect(closed.photoRetentionExpiresAt).toBe('2026-12-16T10:00:00.000Z');

    expect(shouldPurgePhotos(closed, '2026-12-15T10:00:00.000Z')).toBe(false);
    expect(shouldPurgePhotos(closed, '2026-12-16T10:00:00.000Z')).toBe(true);

    const withIncident = completeExpediente(
      baseExpediente(),
      '2026-12-01T10:00:00.000Z',
      true
    );
    expect(withIncident.hasIncident).toBe(true);
    expect(shouldPurgePhotos(withIncident, '2027-06-01T10:00:00.000Z')).toBe(false);

    const open = baseExpediente();
    expect(shouldPurgePhotos(open, '2027-06-01T10:00:00.000Z')).toBe(false);
  });

  it('keeps the PX record when clearing photos', () => {
    const cleared = clearExpedientePhotos(baseExpediente());
    expect(cleared.photos).toEqual([]);
    expect(cleared.referenceCode).toBe('PX-1234');
    expect(cleared.status).toBe('presupuesto_guardado');
    expect(cleared.customer.email).toBe('laura@example.com');
  });
});

describe('post-service Google review link', () => {
  it('stores a review request keyed to PX reference and customer identity', () => {
    const requested = requestExpedienteReview(
      baseExpediente(),
      '2026-12-20T12:00:00.000Z'
    );
    expect(requested.reviewRequest).toEqual({
      requestedAtIso: '2026-12-20T12:00:00.000Z',
      referenceCode: 'PX-1234',
      customerEmail: 'laura@example.com',
      customerName: 'Laura García',
      authUserId: null,
      googlePlaceId: null,
    });
  });

  it('falls back to Google Maps search until a real Place ID exists', () => {
    expect(buildExpedienteReviewUrl(baseExpediente())).toBe(
      'https://www.google.com/maps/search/?api=1&query=PAURONEXPRESS'
    );
    expect(buildExpedienteReviewUrl(baseExpediente(), 'ChIJ-real-place')).toBe(
      'https://search.google.com/local/writereview?placeid=ChIJ-real-place'
    );
  });
});
