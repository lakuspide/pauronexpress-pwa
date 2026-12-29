import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { NewExpedienteInput } from '../../core/domain/expediente.models';
import { QUOTE_REFERENCE_PATTERN } from '../../core/domain/expediente.models';
import {
  EXPEDIENTES_STORAGE_KEY,
  MockExpedienteRepository,
  generateReferenceCode,
} from './expediente-repository.mock';

function input(overrides: Partial<NewExpedienteInput> = {}): NewExpedienteInput {
  return {
    status: 'presupuesto_guardado',
    estimatedPriceEur: 981.18,
    pickup: 'Barcelona',
    destination: 'Madrid',
    serviceCategory: 'hogar',
    propertyType: 'piso-pequeno',
    tierId: 'mudanza-hogar',
    selectedExtras: [],
    roomsPresetId: 'piso-1-2',
    datePreference: 'esta-semana',
    customDate: '2026-12-29',
    timeWindow: 'manana',
    customer: { fullName: 'Laura García', phone: '600123456', email: 'laura@example.com' },
    photos: [],
    authUserId: null,
    closedAtIso: null,
    photoRetentionExpiresAt: null,
    hasIncident: false,
    ...overrides,
  };
}

describe('MockExpedienteRepository', () => {
  beforeEach(() => {
    window.localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('creates unique PX-xxxx references and persists them', async () => {
    const repo = TestBed.inject(MockExpedienteRepository);
    const first = await repo.create(input());
    const second = await repo.create(input({ destination: 'Valencia' }));

    expect(first.referenceCode).toMatch(QUOTE_REFERENCE_PATTERN);
    expect(second.referenceCode).toMatch(QUOTE_REFERENCE_PATTERN);
    expect(first.referenceCode).not.toBe(second.referenceCode);
    expect(first.reviewRequest).toBeNull();

    const raw = window.localStorage.getItem(EXPEDIENTES_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const list = await repo.list();
    expect(list).toHaveLength(2);
  });

  it('updates an existing expediente by reference', async () => {
    const repo = TestBed.inject(MockExpedienteRepository);
    const created = await repo.create(input());
    await repo.update({ ...created, hasIncident: true, status: 'servicio_finalizado' });
    const list = await repo.list();
    expect(list[0]?.status).toBe('servicio_finalizado');
    expect(list[0]?.hasIncident).toBe(true);
  });

  it('never reuses existing references when picking a code', () => {
    const taken = new Set<string>();
    for (let n = 1000; n <= 9998; n += 1) taken.add(`PX-${n}`);
    expect(generateReferenceCode(taken)).toBe('PX-9999');
  });
});
