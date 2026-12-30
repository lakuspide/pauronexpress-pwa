import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EXPEDIENTE_REPOSITORY } from '../../core/ports/expediente-repository.port';
import { TripDraftService } from '../../core/services/trip-draft.service';
import { MockExpedienteRepository } from '../../shared/data/expediente-repository.mock';
import { QuoteCheckout } from './quote-checkout';

async function settle(fixture: { detectChanges: () => void; whenStable: () => Promise<unknown> }) {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  fixture.detectChanges();
  await fixture.whenStable();
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  fixture.detectChanges();
}

async function fillAndSubmitCheckout(fixture: Awaited<ReturnType<typeof createFixture>>) {
  const el = fixture.nativeElement as HTMLElement;
  const inputs: Record<string, string> = {
    'checkout-full-name': 'Laura García',
    'checkout-phone': '600 123 456',
    'checkout-email': 'laura@example.com',
  };
  for (const [id, value] of Object.entries(inputs)) {
    const input = el.querySelector<HTMLInputElement>(`#${id}`);
    expect(input).toBeTruthy();
    if (input) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
  }
  fixture.detectChanges();
  const form = el.querySelector('form');
  expect(form).toBeTruthy();
  form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await settle(fixture);
}

async function createFixture() {
  const fixture = TestBed.createComponent(QuoteCheckout);
  await fixture.whenStable();
  return fixture;
}

function completeService(draft: TripDraftService, destination = 'Madrid'): void {
  draft.updateRoute('Barcelona', destination, null, null);
  draft.selectServiceCategory('hogar');
  draft.selectPropertyType('piso-pequeno');
}

describe('QuoteCheckout (step 4)', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [QuoteCheckout],
      providers: [
        provideRouter([]),
        { provide: EXPEDIENTE_REPOSITORY, useClass: MockExpedienteRepository },
      ],
    }).compileComponents();
  });

  it('blocks checkout until category and property type are selected', async () => {
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Barcelona', 'Madrid', null, null);
    const fixture = await createFixture();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Falta completar el servicio');
    expect(el.querySelector('form')).toBeNull();
  });

  it('shows summary, displacement-only estimate, optional Google sign-in and no WhatsApp link before saving', async () => {
    const draft = TestBed.inject(TripDraftService);
    completeService(draft);
    draft.setOriginAccess({ floor: '3º', lift: 'con-ascensor' });
    draft.setDestinationAccess({ floor: 'Bajo', lift: 'ascensor-pequeno' });
    const fixture = await createFixture();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('981,18 €');
    expect(text).toContain('Solo desplazamiento');
    expect(text).toContain('Hogar');
    expect(text).toContain('Piso pequeño');
    expect(text).toContain('Acceso origen');
    expect(text).toContain('3º · Con ascensor');
    expect(text).toContain('Acceso destino');
    expect(text).toContain('Bajo · Ascensor pequeño / montacargas');
    expect(text).toContain('Continuar con Google');
    expect(text).toContain('No bloquea el guardado');
    expect(text).toContain('Guarda primero tu presupuesto');
    expect(text).not.toContain('Total presupuesto neto');
    expect(el.querySelector('a[href*="wa.me"]')).toBeNull();
    expect(text).not.toMatch(/\bIVA\b|\bVAT\b|impuesto/i);
  });

  it('shows no fixed amount when the route is Baleares with ferry', async () => {
    const draft = TestBed.inject(TripDraftService);
    completeService(draft, 'Palma de Mallorca');
    const fixture = await createFixture();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('A consultar en contacto directo');
    expect(text).not.toContain('1.090');
    expect(text).not.toContain('981,18');
  });

  it('saves without login, creates a PX-xxxx reference before enabling WhatsApp, and shows the PWA prompt and review link', async () => {
    const draft = TestBed.inject(TripDraftService);
    const repo = TestBed.inject(EXPEDIENTE_REPOSITORY);
    completeService(draft);
    draft.setOriginAccess({ floor: '3º', lift: 'con-ascensor' });
    draft.setDestinationAccess({ floor: 'Bajo', lift: 'ascensor-pequeno' });
    const fixture = await createFixture();
    const el = fixture.nativeElement as HTMLElement;

    const submit = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Guardar presupuesto y obtener referencia')
    );
    submit?.click();
    await settle(fixture);
    expect(el.textContent).toContain('Escribe tu nombre y apellidos.');
    expect((await repo.list()).length).toBe(0);

    await fillAndSubmitCheckout(fixture);
    const text = el.textContent ?? '';
    expect(text).toContain('Presupuesto guardado');
    expect(el.querySelector('#checkout-saved-status')?.getAttribute('tabindex')).toBe('-1');
    expect(text).toContain('Enviar resumen por WhatsApp');
    expect(text).toContain('Abrir WhatsApp con el resumen');
    const referenceMatch = /PX-\d{4}/.exec(text);
    expect(referenceMatch).not.toBeNull();
    const reference = referenceMatch?.[0] ?? '';

    const saved = await repo.list();
    expect(saved).toHaveLength(1);
    expect(saved[0]?.referenceCode).toBe(reference);
    expect(saved[0]?.authUserId).toBeNull();
    expect(saved[0]?.serviceCategory).toBe('hogar');
    expect(saved[0]?.propertyType).toBe('piso-pequeno');
    expect(saved[0]?.originAccess).toEqual({ floor: '3º', lift: 'con-ascensor' });
    expect(saved[0]?.destinationAccess).toEqual({ floor: 'Bajo', lift: 'ascensor-pequeno' });
    expect(saved[0]?.estimatedPriceEur).toBe(981.18);
    expect(saved[0]?.customer.email).toBe('laura@example.com');

    const whatsappLink = el.querySelector<HTMLAnchorElement>('a[href*="wa.me"]');
    expect(whatsappLink).toBeTruthy();
    expect(whatsappLink?.getAttribute('target')).toBe('_blank');
    expect(whatsappLink?.getAttribute('rel')).toBe('noopener noreferrer');
    const href = whatsappLink?.getAttribute('href') ?? '';
    const decoded = decodeURIComponent(href.split('text=')[1] ?? '');
    expect(decoded).toContain(reference);
    expect(decoded).toContain('Acceso origen: 3º · Con ascensor');
    expect(decoded).toContain('Acceso destino: Bajo · Ascensor pequeño / montacargas');
    expect(decoded).toContain('Categoría: Hogar');
    expect(decoded).toContain('Tipo de inmueble: Piso pequeño');
    expect(decoded).toContain('Desplazamiento (estimación): 981,18 € (solo desplazamiento)');
    expect(decoded).toContain('El resto del servicio se cotiza en contacto directo con la empresa.');
    expect(decoded).toContain('Fotos registradas en la web: 0 (no se adjuntan automáticamente)');
    expect(decoded).toContain(
      `Enviaré fotos o vídeos adicionales manualmente en este chat citando la referencia ${reference}.`
    );

    expect(text).toContain('Instala PauronExpress en tu móvil');
    const installBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Ver cómo añadir en mi móvil')
    );
    expect(installBtn).toBeTruthy();
    installBtn?.click();
    await fixture.whenStable();
    expect(el.textContent).toContain('En Android (Chrome, Edge o Samsung Internet)');
    expect(el.textContent).toContain('Instalar app');

    const reviewLink = el.querySelector<HTMLAnchorElement>('a[href*="google.com/maps/search"]');
    expect(reviewLink).toBeTruthy();
    expect(reviewLink?.getAttribute('target')).toBe('_blank');
    expect(reviewLink?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(reviewLink?.textContent).toContain('Dejar reseña en Google');
    expect(reviewLink?.textContent).toContain(reference);
  });

  it('opens WhatsApp externally with the saved PX reference without resetting state', async () => {
    const draft = TestBed.inject(TripDraftService);
    completeService(draft);
    const fixture = await createFixture();
    await fillAndSubmitCheckout(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const reference = /PX-\d{4}/.exec(el.textContent ?? '')?.[0] ?? '';
    const link = el.querySelector<HTMLAnchorElement>('a[href*="wa.me"]');
    expect(link).toBeTruthy();

    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    link?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await fixture.whenStable();

    expect(openSpy).toHaveBeenCalledTimes(1);
    const [url, target, features] = openSpy.mock.calls[0] ?? [];
    expect(String(url)).toContain('https://wa.me/34634139782?text=');
    expect(target).toBe('_blank');
    expect(features).toBe('noopener,noreferrer');
    expect(el.textContent).toContain('Presupuesto guardado');
    expect(el.textContent).toContain(reference);
    expect(draft.draft().pickup).toBe('Barcelona');
    openSpy.mockRestore();
  });
});
