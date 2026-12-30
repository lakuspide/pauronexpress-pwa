import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { TripDraftService } from '../../core/services/trip-draft.service';
import { QuoteConfig } from './quote-config';

describe('QuoteConfig (step 3 displacement estimate)', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [QuoteConfig],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows only the km reference for mainland routes and no closed total or extras', async () => {
    const fixture = TestBed.createComponent(QuoteConfig);
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Barcelona', 'Madrid', null, null);
    draft.selectServiceCategory('hogar');
    draft.selectPropertyType('piso-pequeno');
    draft.setOriginAccess({ floor: '3º', lift: 'con-ascensor' });
    draft.setDestinationAccess({ floor: 'Bajo', lift: 'ascensor-pequeno' });
    draft.toggleExtra('plataforma-elevadora');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Presupuesto orientativo de desplazamiento');
    expect(text).toContain('Solo desplazamiento');
    expect(text).toContain('981,18 €');
    expect(text).toContain('0,79 €/km');
    expect(text).toContain('ida y vuelta');
    expect(text).toContain('únicamente al desplazamiento');
    expect(text).toContain('Hogar');
    expect(text).toContain('Piso pequeño');
    expect(text).toContain('Acceso origen');
    expect(text).toContain('3º · Con ascensor');
    expect(text).toContain('Acceso destino');
    expect(text).toContain('Bajo · Ascensor pequeño / montacargas');
    expect(text).not.toContain('Total presupuesto neto');
    expect(text).not.toContain('Desglose');
    expect(text).not.toContain('1.090');
    expect(text).not.toContain('170');
    expect(text).not.toMatch(/\bIVA\b|\bVAT\b|impuesto/i);

    expect(
      el.querySelector('[role="radiogroup"][aria-label="Selecciona el tamaño de tu vivienda"]')
    ).toBeNull();
    expect(el.querySelectorAll('[role="radiogroup"]')).toHaveLength(0);
    const amountButtons = Array.from(el.querySelectorAll('button')).filter((button) =>
      (button.textContent ?? '').includes('€')
    );
    expect(amountButtons).toHaveLength(0);
  });

  it('never adds property volume, extras, urgency or ferry fixed prices to the displacement', async () => {
    const fixture = TestBed.createComponent(QuoteConfig);
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Barcelona', 'Madrid', null, null);
    draft.selectServiceCategory('hogar');
    draft.selectPropertyType('piso-pequeno');
    draft.setDatePreference('urgente');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('981,18 €');

    draft.selectPropertyType('piso-grande');
    draft.toggleExtra('montaje');
    await fixture.whenStable();
    expect(el.textContent).toContain('981,18 €');
    expect(el.textContent).not.toContain('1.091,18');
    expect(el.textContent).not.toContain('110');
    expect(el.textContent).not.toContain('40');
  });

  it('shows Baleares ferry route as direct-contact only with no fixed price', async () => {
    const fixture = TestBed.createComponent(QuoteConfig);
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Barcelona', 'Palma de Mallorca', null, null);
    draft.selectServiceCategory('hogar');
    draft.selectPropertyType('piso-mediano');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Ruta a Baleares con ferry (CP 07xxx)');
    expect(text).toContain('no tiene precio fijo en la web');
    expect(text).toContain('contacto directo');
    expect(text).not.toContain('1.090');
    expect(text).not.toContain('Total presupuesto neto');
    expect(text).not.toMatch(/\bIVA\b|\bVAT\b|impuesto/i);
  });

  it('shows a route-missing state for unsupported Canarias routes', async () => {
    const fixture = TestBed.createComponent(QuoteConfig);
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Barcelona', 'Tenerife', null, null);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Falta completar la ruta');
    expect(text).not.toContain('Estimación de desplazamiento');
  });

  it('shows a service-missing state until category and property type are chosen in step 2', async () => {
    const fixture = TestBed.createComponent(QuoteConfig);
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Barcelona', 'Madrid', null, null);
    draft.selectServiceCategory('hogar');
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Falta completar el servicio');
    expect(text).not.toContain('Estimación de desplazamiento');
  });
});
