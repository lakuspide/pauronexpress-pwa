import { describe, expect, it } from 'vitest';
import type { BookingDraft } from '../../core/domain/trip.models';
import { formatEurEs, getDefaultTravelDateIso } from '../../core/domain/trip.models';
import {
  computeDisplacementEstimate,
  computeRouteStats,
  searchLocalPlaces,
} from './catalog.data';
import { toInsforgeQuoteDto, toNewExpedienteInput } from './quote.adapter';

function draft(overrides: Partial<BookingDraft> = {}): BookingDraft {
  return {
    pickup: ' Barcelona ',
    destination: ' Palma de Mallorca ',
    originPlace: null,
    destinationPlace: null,
    serviceCategory: 'hogar',
    propertyType: 'piso-pequeno',
    originAccess: { floor: ' 3º ', lift: 'con-ascensor' },
    destinationAccess: { floor: ' Bajo ', lift: 'ascensor-pequeno' },
    tierId: 'integral-vip',
    selectedExtras: ['montaje'],
    roomsPresetId: 'piso-1-2',
    datePreference: 'elegir-fecha',
    customDate: getDefaultTravelDateIso(),
    timeWindow: 'manana',
    notes: ' 3º sin ascensor ',
    photos: [
      {
        id: 'p-1',
        fileName: 'salon.jpg',
        mimeType: 'image/jpeg',
        width: 1280,
        height: 720,
        bytes: 120000,
        createdAtIso: '2026-12-28T10:00:00.000Z',
      },
    ],
    customer: {
      fullName: ' Laura García ',
      phone: ' 600123456 ',
      email: ' laura@example.com ',
    },
    ...overrides,
  };
}

function statsFor(source: BookingDraft) {
  return computeRouteStats(
    source.pickup,
    source.destination,
    source.originPlace,
    source.destinationPlace
  );
}

describe('Reference catalog and Insforge DTO adapters', () => {
  it('always returns Valencia first for "Valenc" (non-regression fix)', () => {
    const results = searchLocalPlaces('Valenc');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name).toBe('Valencia');
    expect(results[0].region).toBe('peninsula');
  });

  it('formats Euro amounts with Spanish comma decimal', () => {
    expect(formatEurEs(852.5)).toBe('852,50');
  });

  it('maps a mainland draft into InsforgeQuoteRequestDto v2 with displacement-only estimate', () => {
    const source = draft({ destination: 'Madrid' });
    const stats = statsFor(source);
    const displacement = computeDisplacementEstimate(stats);
    const dto = toInsforgeQuoteDto(
      source,
      stats,
      displacement,
      { id: 'u-1', displayName: 'Ana', email: 'ana@example.com', provider: 'google' },
      'PX-4242'
    );

    expect(dto.schema_version).toBe(2);
    expect(dto.pickup_text).toBe('Barcelona');
    expect(dto.destination_text).toBe('Madrid');
    expect(dto.requires_ferry).toBe(false);
    expect(dto.estimated_price_eur).toBe(981.18);
    expect(dto.price_lines).toEqual([
      { key: 'displacement', amount_eur: 981.18, detail: '0.79 EUR/km round trip' },
    ]);
    expect(dto.auth_user_id).toBe('u-1');
    expect(dto.service_category).toBe('hogar');
    expect(dto.property_type).toBe('piso-pequeno');
    expect(dto.origin_access).toEqual({ floor: '3º', lift: 'con-ascensor' });
    expect(dto.destination_access).toEqual({ floor: 'Bajo', lift: 'ascensor-pequeno' });
    expect(dto.rooms_preset_id).toBe('piso-1-2');
    expect(dto.customer).toEqual({
      full_name: 'Laura García',
      phone: '600123456',
      email: 'laura@example.com',
    });
    expect(dto.photos).toHaveLength(1);
    expect(dto.photos[0]?.file_name).toBe('salon.jpg');
    expect(JSON.stringify(dto).toLowerCase()).not.toMatch(/"iva"|"vat"|"tax"/);
  });

  it('sends Balearic ferry drafts without a fixed price for direct contact', () => {
    const source = draft();
    const stats = statsFor(source);
    const displacement = computeDisplacementEstimate(stats);
    const dto = toInsforgeQuoteDto(source, stats, displacement, null, 'PX-4243');
    expect(dto.requires_ferry).toBe(true);
    expect(dto.estimated_price_eur).toBeNull();
    expect(dto.price_lines).toEqual([]);
  });

  it('builds a guest Expediente input with displacement estimate and no login', () => {
    const source = draft({ destination: 'Madrid' });
    const displacement = computeDisplacementEstimate(statsFor(source));
    const input = toNewExpedienteInput(source, displacement, null);
    expect(input.status).toBe('presupuesto_guardado');
    expect(input.authUserId).toBeNull();
    expect(input.estimatedPriceEur).toBe(981.18);
    expect(input.serviceCategory).toBe('hogar');
    expect(input.propertyType).toBe('piso-pequeno');
    expect(input.originAccess).toEqual({ floor: '3º', lift: 'con-ascensor' });
    expect(input.destinationAccess).toEqual({ floor: 'Bajo', lift: 'ascensor-pequeno' });
    expect(input.customer.fullName).toBe('Laura García');
    expect(input.photos).toEqual(source.photos);
  });
});
