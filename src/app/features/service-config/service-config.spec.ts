import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { PHOTO_STORAGE } from '../../core/ports/photo-storage.port';
import { TripDraftService } from '../../core/services/trip-draft.service';
import { IndexedDbPhotoStorage } from '../../shared/data/photo-storage.idb';
import { ServiceConfig } from './service-config';

describe('ServiceConfig (step 2)', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ServiceConfig],
      providers: [provideRouter([]), { provide: PHOTO_STORAGE, useClass: IndexedDbPhotoStorage }],
    }).compileComponents();
  });

  it('renders Hogar/Comercial categories, base fleet 20 m³ / 1,5 tn, optional extras without amounts and photo input', async () => {
    const fixture = TestBed.createComponent(ServiceConfig);
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Barcelona', 'Madrid', null, null);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Qué y cómo');
    expect(text).toContain('Hogar');
    expect(text).toContain('Comercial');
    expect(text).toContain('20 m³ / 1,5 tn');
    expect(text).toContain('Plataforma elevadora');
    expect(text).toContain('contacto directo');
    expect(text).not.toContain('170');
    expect(text).not.toContain('1.090');
    expect(text).not.toContain('Incluido en tu servicio');
    expect(text).not.toContain('Integral VIP');
    expect(text).not.toContain('Porte Express');
    expect(text).not.toContain('€');
    expect(el.querySelector('a[href*="wa.me"]')).toBeNull();
    expect(
      Array.from(el.querySelectorAll('button')).some((button) =>
        (button.textContent ?? '').includes('WhatsApp')
      )
    ).toBe(false);
    expect(text).not.toMatch(/\bIVA\b|\bVAT\b|impuesto/i);

    const input = el.querySelector('input[type="file"]');
    expect(input?.getAttribute('accept')).toBe('image/*');

    const categoryGroup = el.querySelector(
      '[role="radiogroup"][aria-label="Categoría de servicio"]'
    );
    const categoryButtons = Array.from(categoryGroup?.querySelectorAll('button') ?? []);
    expect(categoryButtons).toHaveLength(2);
    for (const button of categoryButtons) {
      expect(button.textContent ?? '').not.toContain('€');
    }
  });

  it('requires category and property type before continuing and shows no prices inside selector cards', async () => {
    const fixture = TestBed.createComponent(ServiceConfig);
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Barcelona', 'Madrid', null, null);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const continueBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Ver mi presupuesto')
    );
    expect(continueBtn?.disabled).toBe(true);
    expect(el.textContent).toContain('Elige categoría y tipo de inmueble para continuar.');

    const hogarBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('button[role="radio"]')).find(
      (b) => (b.textContent ?? '').includes('Hogar')
    );
    hogarBtn?.click();
    await fixture.whenStable();
    expect(draft.draft().serviceCategory).toBe('hogar');
    expect(draft.draft().propertyType).toBeNull();
    expect(continueBtn?.disabled).toBe(true);

    const propertyGroup = el.querySelector(
      '[role="radiogroup"][aria-label="Tipo de inmueble"]'
    );
    const propertyButtons = Array.from(propertyGroup?.querySelectorAll('button') ?? []);
    expect(propertyButtons).toHaveLength(4);
    for (const button of propertyButtons) {
      expect(button.textContent ?? '').not.toContain('€');
    }

    const chaletBtn = propertyButtons.find((b) => (b.textContent ?? '').includes('Chalet'));
    chaletBtn?.click();
    await fixture.whenStable();
    expect(draft.draft().propertyType).toBe('chalet');
    expect(draft.draft().roomsPresetId).toBe('piso-3-4');
    expect(continueBtn?.disabled).toBe(false);

    const comercialBtn = Array.from(
      el.querySelectorAll<HTMLButtonElement>('button[role="radio"]')
    ).find((b) => (b.textContent ?? '').includes('Comercial'));
    comercialBtn?.click();
    await fixture.whenStable();
    expect(draft.draft().serviceCategory).toBe('comercial');
    expect(draft.draft().propertyType).toBeNull();
    expect(continueBtn?.disabled).toBe(true);

    const comercialProperty = Array.from(
      el.querySelectorAll<HTMLButtonElement>('button[role="radio"]')
    ).find((b) => (b.textContent ?? '').includes('Local u oficina'));
    comercialProperty?.click();
    await fixture.whenStable();
    expect(draft.draft().propertyType).toBe('comercial');
    expect(continueBtn?.disabled).toBe(false);
  });

  it('never selects the lifting platform or any extra by default', async () => {
    const fixture = TestBed.createComponent(ServiceConfig);
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Barcelona', 'Madrid', null, null);
    await fixture.whenStable();

    expect(draft.draft().selectedExtras).toEqual([]);

    const el = fixture.nativeElement as HTMLElement;
    const liftButton = Array.from(
      el.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')
    ).find((button) => (button.textContent ?? '').includes('Plataforma elevadora'));
    expect(liftButton?.getAttribute('aria-pressed')).toBe('false');
    expect(liftButton?.textContent ?? '').not.toContain('€');
    expect(liftButton?.textContent ?? '').not.toContain('170');
    liftButton?.click();
    await fixture.whenStable();

    expect(draft.draft().selectedExtras).toEqual(['plataforma-elevadora']);
    expect(draft.displacement().amountEur).toBe(981.18);
  });
});
