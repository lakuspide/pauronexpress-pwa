import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TripDraftService } from '../../core/services/trip-draft.service';
import { TruckAudioService } from '../../core/services/truck-audio.service';
import { TripStart } from './trip-start';

describe('TripStart (step 1)', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TripStart],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('shows the full-screen truck hero first and opens the flow without truck sound', async () => {
    const fixture = TestBed.createComponent(TripStart);
    const audio = TestBed.inject(TruckAudioService);
    const playClick = vi.spyOn(audio, 'playClick');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Abrir y cotizar');
    expect(el.textContent).toContain('Desliza hacia arriba');
    expect(el.textContent).not.toContain('arrancar el camión');
    expect(el.querySelector('app-spain-route-map svg')).toBeTruthy();
    expect('playEngineStart' in audio).toBe(false);
    expect(document.body.style.overflow).toBe('hidden');

    const cta = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Abrir y cotizar')
    );
    cta?.click();
    await fixture.whenStable();
    expect(playClick).not.toHaveBeenCalled();
  });

  it('shows editable origin and destination inputs with CP hint next to the route map', async () => {
    const fixture = TestBed.createComponent(TripStart);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const textInputs = Array.from(el.querySelectorAll<HTMLInputElement>('input[type="text"]'));
    expect(textInputs).toHaveLength(2);
    const originInput = el.querySelector<HTMLInputElement>('#home-origin-input');
    const destInput = el.querySelector<HTMLInputElement>('#home-destination-input');
    expect(originInput?.value).toBe('Barcelona');
    expect(originInput?.getAttribute('placeholder')).toContain('Origen');
    expect(originInput?.getAttribute('placeholder')).toContain('CP');
    expect(destInput?.value).toBe('');
    expect(destInput?.getAttribute('placeholder')).toContain('Destino');
    expect(destInput?.getAttribute('placeholder')).toContain('CP');
    expect(el.querySelector('app-spain-route-map svg')).toBeTruthy();
  });

  it('draws the moving truck pin on the route map when origin and destination are set', async () => {
    const fixture = TestBed.createComponent(TripStart);
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Madrid', 'Barcelona', null, null);
    await fixture.whenStable();

    const svg = (fixture.nativeElement as HTMLElement).querySelector(
      'app-spain-route-map svg'
    );
    expect(svg?.getAttribute('aria-label')).toContain(
      'Mapa con la ruta y el camión desde Madrid hasta Barcelona'
    );
    expect(svg?.querySelector('g[transform^="translate("]')).toBeTruthy();
  });

  it('renders step 1, route example images between selection and reviews, and reviews as the final block', async () => {
    const fixture = TestBed.createComponent(TripStart);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Dónde y cuándo');
    expect(text).toContain('Esta semana');
    expect(text).toContain('Elegir fecha');
    expect(text).toContain('Urgente 24/48h');
    expect(text).toContain('Mañana 08:00 - 12:00');
    expect(text).toContain('Marta R.');
    expect(text).toContain('Jordi P.');
    expect(text).toContain('Clínica Eixample');
    expect(text).not.toContain('Galicia');
    expect(text).not.toContain('Integral VIP');
    expect(text).not.toContain('WhatsApp');
    expect(text).not.toContain('IVA');
    expect(text).not.toContain('1.090');
    expect(text).not.toContain('170');

    const images = Array.from(el.querySelectorAll<HTMLImageElement>('img'));
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) {
      expect(image.getAttribute('src') ?? '').toMatch(/\/assets\/webp\/.+\.webp$/);
    }

    const main = el.querySelector('main');
    const sections = Array.from(main?.children ?? []).filter(
      (child) => child.tagName === 'SECTION'
    );
    expect(sections).toHaveLength(3);
    expect(sections[0]?.getAttribute('aria-labelledby')).toBe('booking-headline');
    expect(sections[1]?.id).toBe('rutas-ejemplo');
    expect(sections[2]?.getAttribute('aria-labelledby')).toBe('home-reviews-title');

    const routeSection = el.querySelector('#rutas-ejemplo');
    const routeImages = Array.from(routeSection?.querySelectorAll('img') ?? []);
    expect(routeImages).toHaveLength(6);
    expect(routeSection?.textContent).toContain('Barcelona → Madrid');
    expect(routeSection?.textContent).toContain('Barcelona → Baleares');
    expect(routeSection?.textContent).toContain('Barcelona → Valencia');
    expect(routeSection?.textContent).toContain('Barcelona → País Vasco');
    expect(routeSection?.textContent).toContain('Barcelona → Zaragoza');
    expect(routeSection?.textContent).toContain('Barcelona → Sevilla');

    const headings = Array.from(el.querySelectorAll('h2')).map((h) => h.textContent ?? '');
    expect(headings.at(-1)).toContain('Opiniones reales de clientes');
    expect(main?.lastElementChild).toBe(sections[2]);
  });

  it('route example cards expose a CTA, preload origin/destination and scroll to the quote form', async () => {
    const fixture = TestBed.createComponent(TripStart);
    const draft = TestBed.inject(TripDraftService);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const routeButtons = Array.from(
      el.querySelectorAll<HTMLButtonElement>('#rutas-ejemplo button')
    );
    expect(routeButtons).toHaveLength(6);
    for (const button of routeButtons) {
      expect(button.textContent ?? '').toContain('Continuar');
    }

    const form = el.querySelector<HTMLElement>('#home-quote-form');
    expect(form).toBeTruthy();
    const scrollSpy = vi.fn();
    if (form) form.scrollIntoView = scrollSpy;

    routeButtons[0]?.click();
    await fixture.whenStable();

    expect(draft.draft().pickup).toBe('Barcelona');
    expect(draft.draft().destination).toBe('Madrid');
    expect(draft.routeStats().hasValidRoute).toBe(true);
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    const originInput = el.querySelector<HTMLInputElement>('#home-origin-input');
    const destInput = el.querySelector<HTMLInputElement>('#home-destination-input');
    expect(originInput?.value).toBe('Barcelona');
    expect(destInput?.value).toBe('Madrid');
  });

  it('blocks step 2 until origin and destination form a valid route', async () => {
    const fixture = TestBed.createComponent(TripStart);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const continueBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Elegir servicio y extras')
    );
    continueBtn?.click();
    await fixture.whenStable();

    expect(el.textContent).toContain('Indica origen y destino para continuar.');
  });

  it('navigates to step 2 with a valid route', async () => {
    const fixture = TestBed.createComponent(TripStart);
    const draft = TestBed.inject(TripDraftService);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    draft.updateRoute('Barcelona', 'Madrid', null, null);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const continueBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Elegir servicio y extras')
    );
    continueBtn?.click();
    await fixture.whenStable();

    expect(navigateSpy).toHaveBeenCalledWith('/servicio');
    navigateSpy.mockRestore();
  });

  it('shows the Canarias exclusion message immediately when a 35xxx postcode is entered', async () => {
    const fixture = TestBed.createComponent(TripStart);
    const draft = TestBed.inject(TripDraftService);
    draft.updateRoute('Barcelona', '35001', null, null);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Zona Insular 2 (Canarias, CP 35xxx / 38xxx) no está operativa');
  });
});
