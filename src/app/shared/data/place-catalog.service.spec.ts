import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import catalogJson from '../../../../public/assets/data/spain-places.json';
import { PlaceCatalogService } from './place-catalog.service';

interface RawCatalogFixture {
  readonly provinces: Readonly<Record<string, string>>;
  readonly places: readonly (readonly [string, string, string, number, number, string])[];
}

const rawCatalog = catalogJson as unknown as RawCatalogFixture;

function stubCatalogFetch(payload: unknown, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    text: () => Promise.resolve(JSON.stringify(payload)),
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('PlaceCatalogService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('publishes every non-Canarias municipality and postal code from the bundled JSON asset', () => {
    expect(rawCatalog.places).toHaveLength(8044);
    expect(Object.keys(rawCatalog.provinces)).toHaveLength(50);
    expect(rawCatalog.provinces['35']).toBeUndefined();
    expect(rawCatalog.provinces['38']).toBeUndefined();

    const postalCodes = new Set<string>();
    for (const row of rawCatalog.places) {
      const [id, name, provinceCode, lat, lon, cpCsv] = row;
      expect(id).toMatch(/^\d{5}$/);
      expect(name.length).toBeGreaterThan(0);
      expect(rawCatalog.provinces[provinceCode]).toBeTruthy();
      expect(Number.isFinite(lat)).toBe(true);
      expect(Number.isFinite(lon)).toBe(true);
      const cps = cpCsv.split(',');
      expect(cps.length).toBeGreaterThan(0);
      for (const cp of cps) {
        expect(cp).toMatch(/^\d{5}$/);
        expect(cp.startsWith('35') || cp.startsWith('38')).toBe(false);
        postalCodes.add(cp);
      }
    }
    expect(postalCodes.size).toBe(10429);
  });

  it('keeps the reference fallback working before the catalog is loaded', () => {
    const service = TestBed.inject(PlaceCatalogService);
    expect(service.loaded()).toBe(false);
    expect(service.search('Valenc')[0]?.name).toBe('Valencia');
    expect(service.resolve('28001')?.name).toBe('Madrid');
  });

  it('loads the catalog once and searches all municipalities, provinces, aliases and CPs', async () => {
    const fetchMock = stubCatalogFetch(rawCatalog);
    const service = TestBed.inject(PlaceCatalogService);

    await service.ensureLoaded();
    await service.ensureLoaded();

    expect(service.loaded()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/assets/data/spain-places.json');

    const gijon = service.search('Gijón')[0];
    expect(gijon).toMatchObject({
      id: '33024',
      name: 'Gijón',
      label: 'Gijón, Asturias',
      province: 'Asturias',
      region: 'peninsula',
    });
    expect(gijon.lat).toBeCloseTo(43.5008, 3);
    expect(gijon.lon).toBeCloseTo(-5.6824, 3);

    expect(service.search('Valenc')[0]?.name).toBe('Valencia');
    expect(service.search('Gijón, Asturias')[0]?.id).toBe('33024');
    expect(service.search('Lérida')[0]?.id).toBe('25120');
    expect(service.search('Gerona')[0]?.id).toBe('17079');
    expect(service.search('Alacant')[0]?.id).toBe('03014');
    expect(service.search('Elche')[0]?.name).toContain('Elche');
    expect(service.search('Vitoria Gasteiz')[0]?.name).toBe('Vitoria-Gasteiz');
    expect(service.search('Baleares')[0]?.province).toBe('Illes Balears');
    expect(service.search('Baleares')[0]?.region).toBe('baleares');

    expect(service.search('28001')[0]?.name).toBe('Madrid');
    expect(service.search('07001')[0]?.region).toBe('baleares');
    expect(service.search('33201')[0]?.id).toBe('33024');
    expect(service.search('35001')).toEqual([]);
    expect(service.search('3500')).toEqual([]);

    const shared = service.search('42180', 20);
    expect(shared.length).toBeGreaterThan(1);
    expect(new Set(shared.map((place) => place.id)).size).toBe(shared.length);
    expect(shared.every((place) => place.province === 'Soria')).toBe(true);

    expect(service.search('a')).toEqual([]);
    expect(service.search('a', 20).length).toBeLessThanOrEqual(20);
    expect(service.search('Val', 3).length).toBeLessThanOrEqual(3);
  });

  it('resolves postal codes, exact labels and mainland La Palma without flagging Canarias', async () => {
    stubCatalogFetch(rawCatalog);
    const service = TestBed.inject(PlaceCatalogService);
    await service.ensureLoaded();

    expect(service.resolve('33201')?.id).toBe('33024');
    expect(service.resolve('Gijón')?.id).toBe('33024');
    expect(service.resolve('Gijón, Asturias')?.id).toBe('33024');
    expect(service.resolve('Palma')?.name).toBe('Palma de Mallorca');
    expect(service.resolve('Palma del Río')?.province).toBe('Córdoba');
    expect(service.resolve('La Palma de Cervelló')?.region).toBe('peninsula');
    expect(service.resolve('La Palma del Condado')?.province).toBe('Huelva');
    expect(service.resolve('Cueva del Hierro')?.province).toBe('Cuenca');
    expect(service.resolve('280')).toBeNull();
    expect(service.resolve('Polígono Industrial')).toBeNull();
    expect(service.resolve('35001')).toBeNull();
    expect(service.resolve('La Palma')).toBeNull();
    expect(service.resolve('Las Palmas de Gran Canaria')).toBeNull();
  });

  it('falls back to the reference list when the asset request fails and retries on the next focus', async () => {
    const failingFetch = stubCatalogFetch(rawCatalog, false);
    const service = TestBed.inject(PlaceCatalogService);

    await service.ensureLoaded();
    expect(service.loaded()).toBe(false);
    expect(failingFetch).toHaveBeenCalledTimes(1);
    expect(service.search('Valenc')[0]?.name).toBe('Valencia');
    expect(service.resolve('28001')?.name).toBe('Madrid');

    const retryFetch = stubCatalogFetch(rawCatalog);
    await service.ensureLoaded();
    expect(service.loaded()).toBe(true);
    expect(retryFetch).toHaveBeenCalledTimes(1);
    expect(service.search('Gijón')[0]?.id).toBe('33024');
  });

  it('keeps the fallback when the asset payload is invalid or empty', async () => {
    stubCatalogFetch({ provinces: {}, places: [] });
    const service = TestBed.inject(PlaceCatalogService);

    await service.ensureLoaded();
    expect(service.loaded()).toBe(false);
    expect(service.search('Valenc')[0]?.name).toBe('Valencia');
    expect(service.resolve('28001')?.name).toBe('Madrid');
  });
});
