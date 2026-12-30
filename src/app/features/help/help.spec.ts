import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Help } from './help';

describe('Help page', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Help],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows direct contact channels first: phone, email and WhatsApp', async () => {
    const fixture = TestBed.createComponent(Help);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const phone = el.querySelector<HTMLAnchorElement>('a[href="tel:+34634139782"]');
    const email = el.querySelector<HTMLAnchorElement>(
      'a[href="mailto:pauronexpress.teixeira@gmail.com"]'
    );
    const whatsapp = el.querySelector<HTMLAnchorElement>('a[href^="https://wa.me/34634139782"]');
    expect(phone).toBeTruthy();
    expect(email).toBeTruthy();
    expect(whatsapp).toBeTruthy();
    expect(whatsapp?.getAttribute('target')).toBe('_blank');
    expect(whatsapp?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('keeps FAQ accordions closed by default and toggles answers on click', async () => {
    const fixture = TestBed.createComponent(Help);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const faqButtons = Array.from(
      el.querySelectorAll<HTMLButtonElement>('button[aria-controls^="faq-panel-"]')
    );
    expect(faqButtons).toHaveLength(7);
    for (const button of faqButtons) {
      expect(button.getAttribute('aria-expanded')).toBe('false');
    }
    expect(el.textContent).not.toContain('Trabajamos en toda la Península y en las Islas Baleares');
    expect(el.textContent).not.toContain('No. La plataforma elevadora es un extra opcional');
    expect(el.textContent).not.toContain('Las mascotas y las plantas no se incluyen');

    faqButtons[6]?.click();
    await fixture.whenStable();
    expect(faqButtons[6]?.getAttribute('aria-expanded')).toBe('true');
    expect(el.textContent).toContain('mascotas y las plantas');
    expect(el.textContent).toContain('tratamiento especial');
    faqButtons[6]?.click();
    await fixture.whenStable();

    faqButtons[1]?.click();
    await fixture.whenStable();
    expect(faqButtons[1]?.getAttribute('aria-expanded')).toBe('true');
    expect(el.textContent).toContain('En Catalunya la referencia es de 1,13 €/km solo ida.');

    faqButtons[1]?.click();
    await fixture.whenStable();
    expect(faqButtons[1]?.getAttribute('aria-expanded')).toBe('false');
  });

  it('includes service info, SEO/GEO copy and the four legal documents', async () => {
    const fixture = TestBed.createComponent(Help);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Canarias (CP 35xxx/38xxx): no operativo.');
    expect(text).toContain('Plataforma elevadora');
    expect(text).toContain('15 días');
    expect(text).toContain('Servicios de mudanza y transporte');
    expect(text).toContain('Mudanzas de vivienda');
    expect(text).toContain('Cobertura en Península y Baleares');
    expect(text).toContain('mudanzas en Catalunya');
    expect(text).toContain('transporte exclusivo y exprés desde Barcelona');
    expect(text).toContain('Rutas Zona 1 y Zona 2');
    expect(text).toContain('Baleares con ferry (CP 07xxx)');
    expect(text).toContain('contacto directo');
    expect(text).not.toContain('1.090');
    expect(text).not.toContain('170');
    expect(text).toContain('Aviso legal');
    expect(text).toContain('Política de privacidad');
    expect(text).toContain('Política de cookies');
    expect(text).toContain('Condiciones del servicio');
    expect(text).not.toMatch(/\bIVA\b|\bVAT\b|impuesto/i);
  });
});
