import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { getDefaultTravelDateIso, type RoutePlace } from '../domain/trip.models';
import { OFFER_ROUTES } from '../../shared/data/catalog.data';
import {
  DRAFT_SCHEMA_VERSION,
  DRAFT_STORAGE_KEY,
  LEGACY_DRAFT_STORAGE_KEY,
  TripDraftService,
} from './trip-draft.service';

describe('TripDraftService', () => {
  beforeEach(() => {
    window.localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('defaults to Barcelona origin, no destination/category/property yet, tomorrow date and base presets', () => {
    const service = TestBed.inject(TripDraftService);
    expect(service.draft().pickup).toBe('Barcelona');
    expect(service.draft().destination).toBe('');
    expect(service.draft().serviceCategory).toBeNull();
    expect(service.draft().propertyType).toBeNull();
    expect(service.draft().customDate).toBe(getDefaultTravelDateIso());
    expect(service.draft().tierId).toBe('mudanza-hogar');
    expect(service.draft().roomsPresetId).toBe('piso-1-2');
    expect(service.draft().photos).toEqual([]);
    expect(service.draft().selectedExtras).toEqual([]);
    expect(service.draft().originAccess).toEqual({ floor: '', lift: null });
    expect(service.draft().destinationAccess).toEqual({ floor: '', lift: null });
    expect(service.serviceConfigComplete()).toBe(false);
  });

  it('blocks Canary Islands routes and clears ferry flag', () => {
    const service = TestBed.inject(TripDraftService);
    service.updateRoute('Barcelona', 'Tenerife', null, null);
    expect(service.routeStats().hasUnsupportedCanarias).toBe(true);
    expect(service.routeStats().hasValidRoute).toBe(false);
    expect(service.routeStats().requiresFerry).toBe(false);
  });

  it('flags Baleares ferry route for direct contact with no fixed amount', () => {
    const offer = OFFER_ROUTES.find((o) => o.id === 'bcn-baleares');
    expect(offer).toBeTruthy();
    if (!offer) return;
    const service = TestBed.inject(TripDraftService);
    service.applyOffer(offer);
    expect(service.draft().pickup).toBe('Barcelona');
    expect(service.routeStats().requiresFerry).toBe(true);
    expect(service.routeStats().tariffZone).toBe('insular-1');
    expect(service.displacement().requiresContact).toBe(true);
    expect(service.displacement().amountEur).toBeNull();
  });

  it('computes Barcelona -> Madrid displacement at 621 km and 981,18 €', () => {
    const service = TestBed.inject(TripDraftService);
    service.updateRoute('Barcelona', 'Madrid', null, null);
    expect(service.routeStats().hasValidRoute).toBe(true);
    expect(service.routeStats().distanceKm).toBe(621);
    expect(service.displacement().amountEur).toBe(981.18);
  });

  it('computes routes for catalog municipalities using their stored coordinates', () => {
    const gijon: RoutePlace = {
      id: '33024',
      name: 'Gijón',
      label: 'Gijón, Asturias',
      province: 'Asturias',
      region: 'peninsula',
      x: 112,
      y: 69,
      lat: 43.5008,
      lon: -5.6824,
    };
    const oviedo: RoutePlace = {
      id: '33044',
      name: 'Oviedo',
      label: 'Oviedo, Asturias',
      province: 'Asturias',
      region: 'peninsula',
      x: 111,
      y: 68,
      lat: 43.3619,
      lon: -5.8494,
    };
    const service = TestBed.inject(TripDraftService);
    service.updateRoute(gijon.label, oviedo.label, gijon, oviedo);

    expect(service.routeStats().hasValidRoute).toBe(true);
    expect(service.routeStats().origin?.id).toBe('33024');
    expect(service.routeStats().dest?.id).toBe('33044');
    expect(service.routeStats().distanceKm).toBeGreaterThanOrEqual(12);
    expect(service.routeStats().tariffZone).toBe('zona-1');
    expect(service.displacement().amountEur).not.toBeNull();
  });

  it('maps category and property type to the existing tier and volume presets', () => {
    const service = TestBed.inject(TripDraftService);
    service.selectServiceCategory('hogar');
    expect(service.draft().serviceCategory).toBe('hogar');
    expect(service.draft().propertyType).toBeNull();
    expect(service.draft().tierId).toBe('mudanza-hogar');
    expect(service.serviceConfigComplete()).toBe(false);

    service.selectPropertyType('piso-mediano');
    expect(service.draft().propertyType).toBe('piso-mediano');
    expect(service.draft().roomsPresetId).toBe('piso-1-2');
    expect(service.serviceConfigComplete()).toBe(false);

    service.selectPropertyType('chalet');
    expect(service.draft().roomsPresetId).toBe('piso-3-4');

    service.selectServiceCategory('comercial');
    expect(service.draft().propertyType).toBeNull();
    expect(service.draft().tierId).toBe('mudanza-comercial');
    expect(service.draft().roomsPresetId).toBe('piso-1-2');
    expect(service.serviceConfigComplete()).toBe(false);

    service.selectPropertyType('comercial');
    expect(service.draft().roomsPresetId).toBe('piso-3-4');
  });

  it('keeps displacement independent from extras, property volume, category and urgency', () => {
    const service = TestBed.inject(TripDraftService);
    service.updateRoute('Barcelona', 'Madrid', null, null);
    expect(service.displacement().amountEur).toBe(981.18);

    service.selectServiceCategory('comercial');
    service.selectPropertyType('comercial');
    service.toggleExtra('montaje');
    service.toggleExtra('plataforma-elevadora');
    service.setDatePreference('urgente');
    expect(service.displacement().amountEur).toBe(981.18);
  });

  it('tracks photos metadata and customer details in the draft', () => {
    const service = TestBed.inject(TripDraftService);
    service.addPhoto({
      id: 'p-1',
      fileName: 'salon.jpg',
      mimeType: 'image/jpeg',
      width: 1280,
      height: 720,
      bytes: 120000,
      createdAtIso: '2026-12-28T10:00:00.000Z',
    });
    expect(service.draft().photos).toHaveLength(1);
    const removed = service.removePhoto('p-1');
    expect(removed?.fileName).toBe('salon.jpg');
    expect(service.draft().photos).toHaveLength(0);

    service.setCustomer({ fullName: 'Laura García', phone: '600123456', email: 'laura@example.com' });
    expect(service.draft().customer.fullName).toBe('Laura García');
  });

  it('persists property access floor and lift / service hoist in the current schema', () => {
    const service = TestBed.inject(TripDraftService);
    service.setOriginAccess({ floor: ' 3º ', lift: 'con-ascensor' });
    service.setDestinationAccess({ floor: 'Bajo', lift: 'ascensor-pequeno' });
    expect(service.draft().originAccess).toEqual({ floor: '3º', lift: 'con-ascensor' });
    expect(service.draft().destinationAccess).toEqual({
      floor: 'Bajo',
      lift: 'ascensor-pequeno',
    });

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const reloaded = TestBed.inject(TripDraftService);
    expect(reloaded.draft().originAccess).toEqual({ floor: '3º', lift: 'con-ascensor' });
    expect(reloaded.draft().destinationAccess).toEqual({
      floor: 'Bajo',
      lift: 'ascensor-pequeno',
    });
  });

  it('persists schema v5 and migrates legacy v2 drafts into category and property type', () => {
    const service = TestBed.inject(TripDraftService);
    service.updateRoute('Barcelona', 'Madrid', null, null);
    const stored = JSON.parse(window.localStorage.getItem(DRAFT_STORAGE_KEY) ?? '{}') as {
      schemaVersion?: number;
    };
    expect(stored.schemaVersion).toBe(DRAFT_SCHEMA_VERSION);
    expect(DRAFT_SCHEMA_VERSION).toBe(5);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    window.localStorage.clear();
    window.localStorage.setItem(
      LEGACY_DRAFT_STORAGE_KEY,
      JSON.stringify({
        pickup: 'Madrid',
        destination: 'Valencia',
        originPlace: null,
        destinationPlace: null,
        tierId: 'integral-vip',
        selectedExtras: ['montaje', 'unknown-extra'],
        datePreference: 'urgente',
        customDate: '2020-01-01',
        timeWindow: 'tarde',
        notes: 'legacy',
      })
    );
    const migrated = TestBed.inject(TripDraftService);
    expect(migrated.draft().pickup).toBe('Madrid');
    expect(migrated.draft().destination).toBe('Valencia');
    expect(migrated.draft().serviceCategory).toBe('hogar');
    expect(migrated.draft().propertyType).toBe('piso-pequeno');
    expect(migrated.draft().tierId).toBe('mudanza-hogar');
    expect(migrated.draft().selectedExtras).toEqual(['montaje']);
    expect(migrated.draft().roomsPresetId).toBe('piso-1-2');
    expect(migrated.draft().datePreference).toBe('urgente');
    expect(migrated.draft().timeWindow).toBe('tarde');
    expect(migrated.draft().originAccess).toEqual({ floor: '', lift: null });
    expect(migrated.draft().destinationAccess).toEqual({ floor: '', lift: null });
    expect(migrated.draft().customDate).toBe(getDefaultTravelDateIso());
    expect(window.localStorage.getItem(LEGACY_DRAFT_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
  });

  it('preserves explicit null selections on current-schema drafts after reload', () => {
    window.localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: DRAFT_SCHEMA_VERSION,
        pickup: 'Barcelona',
        destination: 'Madrid',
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
        customer: { fullName: '', phone: '', email: '' },
      })
    );
    const service = TestBed.inject(TripDraftService);
    expect(service.draft().serviceCategory).toBeNull();
    expect(service.draft().propertyType).toBeNull();
    expect(service.serviceConfigComplete()).toBe(false);
  });

  it('migrates legacy v4 drafts without access and preserves explicit null step-2 selections', () => {
    window.localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 4,
        pickup: 'Barcelona',
        destination: 'Madrid',
        originPlace: null,
        destinationPlace: null,
        serviceCategory: null,
        propertyType: null,
        tierId: 'mudanza-hogar',
        selectedExtras: [],
        roomsPresetId: 'piso-1-2',
        datePreference: 'esta-semana',
        customDate: getDefaultTravelDateIso(),
        timeWindow: 'manana',
        notes: '',
        photos: [],
        customer: { fullName: '', phone: '', email: '' },
      })
    );
    const service = TestBed.inject(TripDraftService);
    expect(service.draft().serviceCategory).toBeNull();
    expect(service.draft().propertyType).toBeNull();
    expect(service.draft().originAccess).toEqual({ floor: '', lift: null });
    expect(service.draft().destinationAccess).toEqual({ floor: '', lift: null });
  });
});
