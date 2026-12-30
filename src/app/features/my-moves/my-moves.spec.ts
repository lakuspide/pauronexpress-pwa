import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NewExpedienteInput } from '../../core/domain/expediente.models';
import { EXPEDIENTE_REPOSITORY } from '../../core/ports/expediente-repository.port';
import { PHOTO_STORAGE } from '../../core/ports/photo-storage.port';
import { MockExpedienteRepository } from '../../shared/data/expediente-repository.mock';
import { IndexedDbPhotoStorage } from '../../shared/data/photo-storage.idb';
import { MyMoves } from './my-moves';

function expedienteInput(overrides: Partial<NewExpedienteInput> = {}): NewExpedienteInput {
  return {
    status: 'presupuesto_guardado',
    estimatedPriceEur: 981.18,
    pickup: 'Barcelona',
    destination: 'Madrid',
    serviceCategory: 'hogar',
    propertyType: 'piso-pequeno',
    originAccess: { floor: '3º', lift: 'con-ascensor' },
    destinationAccess: { floor: 'Bajo', lift: 'ascensor-pequeno' },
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
    ...overrides,
  };
}

async function settle(fixture: { detectChanges: () => void; whenStable: () => Promise<unknown> }) {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  fixture.detectChanges();
  await fixture.whenStable();
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  fixture.detectChanges();
}

describe('MyMoves', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [MyMoves],
      providers: [
        provideRouter([]),
        { provide: EXPEDIENTE_REPOSITORY, useClass: MockExpedienteRepository },
        { provide: PHOTO_STORAGE, useClass: IndexedDbPhotoStorage },
      ],
    }).compileComponents();
  });

  it('lists saved expedientes with their PX reference and WhatsApp summary link', async () => {
    const repo = TestBed.inject(EXPEDIENTE_REPOSITORY);
    const saved = await repo.create(expedienteInput());
    const fixture = TestBed.createComponent(MyMoves);
    fixture.detectChanges();
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain(saved.referenceCode);
    expect(text).toContain('Presupuesto guardado');
    expect(text).toContain('Barcelona → Madrid');
    expect(text).toContain('Hogar');
    expect(text).toContain('Piso pequeño');
    expect(text).toContain('3º · Con ascensor');
    expect(text).toContain('Bajo · Ascensor pequeño / montacargas');
    expect(text).toContain('Desplazamiento (estimación)');
    expect(text).toContain('981,18 € · Solo desplazamiento');
    const link = el.querySelector<HTMLAnchorElement>('a[href*="wa.me"]');
    expect(link?.getAttribute('target')).toBe('_blank');
    const decoded = decodeURIComponent(link?.getAttribute('href') ?? '');
    expect(decoded).toContain(saved.referenceCode);
    expect(decoded).toContain('Acceso origen: 3º · Con ascensor');
    expect(decoded).toContain('Acceso destino: Bajo · Ascensor pequeño / montacargas');
  });

  it('marks a service as finished and enables a one-tap review link keyed to PX and customer', async () => {
    const repo = TestBed.inject(EXPEDIENTE_REPOSITORY);
    const saved = await repo.create(expedienteInput());
    const fixture = TestBed.createComponent(MyMoves);
    fixture.detectChanges();
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;

    const finishBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Marcar servicio como finalizado')
    );
    expect(finishBtn).toBeTruthy();
    finishBtn?.click();
    await settle(fixture);

    expect(el.textContent).toContain('Servicio finalizado');
    expect(el.textContent).toContain('Fotos conservadas hasta');
    expect(el.textContent).toContain('Dejar reseña en Google');
    expect(el.textContent).toContain(saved.referenceCode);

    const reviewLink = el.querySelector<HTMLAnchorElement>(
      'a[href*="google.com/maps/search"]'
    );
    expect(reviewLink).toBeTruthy();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    reviewLink?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await settle(fixture);
    expect(openSpy).toHaveBeenCalledWith(
      'https://www.google.com/maps/search/?api=1&query=PAURONEXPRESS',
      '_blank',
      'noopener,noreferrer'
    );
    openSpy.mockRestore();

    const updated = (await repo.list())[0];
    expect(updated?.status).toBe('servicio_finalizado');
    expect(updated?.reviewRequest?.referenceCode).toBe(saved.referenceCode);
    expect(updated?.reviewRequest?.customerEmail).toBe('laura@example.com');
    expect(updated?.reviewRequest?.customerName).toBe('Laura García');
    expect(updated?.reviewRequest?.authUserId).toBeNull();
    expect(el.textContent).toContain('Reseña solicitada');
  });

  it('keeps photos when the service is closed with an incident', async () => {
    const repo = TestBed.inject(EXPEDIENTE_REPOSITORY);
    await repo.create(expedienteInput());
    const fixture = TestBed.createComponent(MyMoves);
    fixture.detectChanges();
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;

    const incident = el.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(incident).toBeTruthy();
    incident?.click();
    fixture.detectChanges();

    const finishBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Marcar servicio como finalizado')
    );
    finishBtn?.click();
    await settle(fixture);

    expect(el.textContent).toContain('Con incidencia');
    expect(el.textContent).not.toContain('Fotos conservadas hasta');
    const updated = (await repo.list())[0];
    expect(updated?.hasIncident).toBe(true);
    expect(updated?.photos).toHaveLength(1);
  });
});
