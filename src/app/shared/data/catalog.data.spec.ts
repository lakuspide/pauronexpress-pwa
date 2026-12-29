import { describe, expect, it } from 'vitest';
import type { RoutePlace } from '../../core/domain/trip.models';
import {
  computeDisplacementEstimate,
  computeRouteStats,
  isBalearesText,
  isCanariasText,
} from './catalog.data';

function place(overrides: Partial<RoutePlace> & Pick<RoutePlace, 'id' | 'name' | 'province'>): RoutePlace {
  const label = overrides.label ?? `${overrides.name}, ${overrides.province}`;
  return {
    label,
    region: 'peninsula',
    x: 162,
    y: 152,
    lat: 40.4168,
    lon: -3.7038,
    ...overrides,
  };
}

describe('catalog displacement engine (km reference only, no closed prices)', () => {
  it('prices BCN <-> Madrid at 621 km and 981,18 € on Zone 1 round trip', () => {
    const outboundStats = computeRouteStats('Barcelona', 'Madrid', null, null);
    expect(outboundStats.distanceKm).toBe(621);
    expect(outboundStats.tariffZone).toBe('zona-1');
    expect(outboundStats.requiresFerry).toBe(false);
    const outbound = computeDisplacementEstimate(outboundStats);
    expect(outbound.ratePerKm).toBe(0.79);
    expect(outbound.roundTrip).toBe(true);
    expect(outbound.amountEur).toBe(981.18);

    const inboundStats = computeRouteStats('Madrid', 'Barcelona', null, null);
    expect(inboundStats.distanceKm).toBe(621);
    expect(inboundStats.tariffZone).toBe('zona-1');
    expect(computeDisplacementEstimate(inboundStats).amountEur).toBe(981.18);
  });

  it('resolves mainland postcodes to reference places for the km estimate', () => {
    const stats = computeRouteStats('08001', '28001', null, null);
    expect(stats.hasValidRoute).toBe(true);
    expect(stats.distanceKm).toBe(621);
    expect(stats.tariffZone).toBe('zona-1');
    expect(computeDisplacementEstimate(stats).amountEur).toBe(981.18);
  });

  it('applies Catalunya one-way rate of 1,13 €/km when both ends are in Catalunya', () => {
    const stats = computeRouteStats('Barcelona', 'Girona', null, null);
    expect(stats.tariffZone).toBe('catalunya');
    expect(stats.distanceKm).not.toBeNull();
    const estimate = computeDisplacementEstimate(stats);
    const km = stats.distanceKm ?? 0;
    expect(estimate.ratePerKm).toBe(1.13);
    expect(estimate.roundTrip).toBe(false);
    expect(estimate.amountEur).toBe(Math.round(km * 1.13 * 100) / 100);
  });

  it('applies Zone 2 round-trip rate of 0,69 €/km on long mainland routes', () => {
    const stats = computeRouteStats('Barcelona', 'Sevilla', null, null);
    expect(stats.tariffZone).toBe('zona-2');
    expect(stats.distanceKm).toBeGreaterThan(750);
    const estimate = computeDisplacementEstimate(stats);
    const km = stats.distanceKm ?? 0;
    expect(estimate.ratePerKm).toBe(0.69);
    expect(estimate.roundTrip).toBe(true);
    expect(estimate.amountEur).toBe(Math.round(km * 2 * 0.69 * 100) / 100);
  });

  it('flags Balearic postcodes (07xxx) with ferry for direct contact and no fixed price', () => {
    const stats = computeRouteStats('08001', '07001', null, null);
    expect(stats.requiresFerry).toBe(true);
    expect(stats.tariffZone).toBe('insular-1');
    expect(stats.hasUnsupportedCanarias).toBe(false);
    const estimate = computeDisplacementEstimate(stats);
    expect(estimate.requiresFerry).toBe(true);
    expect(estimate.requiresContact).toBe(true);
    expect(estimate.ratePerKm).toBeNull();
    expect(estimate.amountEur).toBeNull();
  });

  it('blocks Canarias postcodes (35xxx / 38xxx) as Insular 2 everywhere', () => {
    for (const cp of ['35001', '38001', 'Las Palmas de Gran Canaria', 'Santa Cruz de Tenerife']) {
      const stats = computeRouteStats('08001', cp, null, null);
      expect(stats.hasUnsupportedCanarias).toBe(true);
      expect(stats.hasValidRoute).toBe(false);
      expect(stats.tariffZone).toBeNull();
      expect(stats.requiresFerry).toBe(false);
      const estimate = computeDisplacementEstimate(stats);
      expect(estimate.amountEur).toBeNull();
      expect(estimate.ratePerKm).toBeNull();
      expect(estimate.requiresContact).toBe(false);
    }
  });

  it('returns no estimate fields for an incomplete route and never itemises tax', () => {
    const estimate = computeDisplacementEstimate(computeRouteStats('Barcelona', '', null, null));
    expect(Object.keys(estimate).sort()).toEqual([
      'amountEur',
      'distanceKm',
      'ratePerKm',
      'requiresContact',
      'requiresFerry',
      'roundTrip',
      'tariffZone',
    ]);
    expect(estimate.amountEur).toBeNull();
    expect(JSON.stringify(estimate).toLowerCase()).not.toMatch(/iva|vat|tax|impuest/);
  });

  it('does not confuse mainland La Palma or Cueva del Hierro with Canarias', () => {
    for (const text of [
      'La Palma de Cervelló',
      'La Palma del Condado',
      "La Palma d'Ebre",
      'Cueva del Hierro',
      'Palma del Río',
    ]) {
      expect(isCanariasText(text)).toBe(false);
    }
    for (const text of [
      'Las Palmas',
      'Las Palmas de Gran Canaria',
      'Santa Cruz de Tenerife',
      'Santa Cruz de la Palma',
      'La Palma',
      'El Hierro',
      '35001',
      '38001',
    ]) {
      expect(isCanariasText(text)).toBe(true);
    }
  });

  it('does not treat mainland Palma municipalities as Balearic ferry routes', () => {
    for (const text of ['Palma del Río', 'La Palma del Condado', 'La Palma de Cervelló']) {
      expect(isBalearesText(text)).toBe(false);
    }
    for (const text of ['Palma', 'Palma, Illes Balears', 'Palma de Mallorca', 'Ibiza', '07001']) {
      expect(isBalearesText(text)).toBe(true);
    }

    const palmaRio = place({
      id: '14049',
      name: 'Palma del Río',
      province: 'Córdoba',
      lat: 37.7,
      lon: -5.28,
    });
    const stats = computeRouteStats('Barcelona', palmaRio.label, null, palmaRio);
    expect(stats.hasUnsupportedCanarias).toBe(false);
    expect(stats.requiresFerry).toBe(false);
    expect(stats.dest?.id).toBe('14049');
    expect(stats.tariffZone).toBe('zona-2');

    const cervello = place({
      id: '08205',
      name: 'La Palma de Cervelló',
      province: 'Barcelona',
      lat: 41.4167,
      lon: 1.9667,
    });
    const cervelloStats = computeRouteStats('Barcelona', cervello.label, null, cervello);
    expect(cervelloStats.hasUnsupportedCanarias).toBe(false);
    expect(cervelloStats.requiresFerry).toBe(false);
    expect(cervelloStats.tariffZone).toBe('catalunya');
  });

  it('uses resolved place provinces for Catalunya zone on any Catalan municipality', () => {
    const vic = place({
      id: '08298',
      name: 'Vic',
      province: 'Barcelona',
      lat: 41.9301,
      lon: 2.2549,
    });
    const figueres = place({
      id: '17066',
      name: 'Figueres',
      province: 'Girona',
      lat: 42.2667,
      lon: 2.9667,
    });
    const stats = computeRouteStats(vic.label, figueres.label, vic, figueres);
    expect(stats.hasValidRoute).toBe(true);
    expect(stats.distanceKm).toBeGreaterThan(0);
    expect(stats.tariffZone).toBe('catalunya');
    expect(computeDisplacementEstimate(stats).ratePerKm).toBe(1.13);
  });
});
