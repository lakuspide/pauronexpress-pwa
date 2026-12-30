import { Injectable } from '@angular/core';
import type { Expediente, NewExpedienteInput } from '../../core/domain/expediente.models';
import { QUOTE_REFERENCE_PATTERN } from '../../core/domain/expediente.models';
import { sanitizePropertyAccess } from '../../core/domain/property-access';
import type { ExpedienteRepositoryPort } from '../../core/ports/expediente-repository.port';
import { resolvePropertyType, resolveServiceCategory } from './catalog.data';

export const EXPEDIENTES_STORAGE_KEY = 'pauronexpress_expedientes_v1';

export function generateReferenceCode(existing: ReadonlySet<string>): string {
  const free: number[] = [];
  for (let n = 1000; n <= 9999; n += 1) {
    if (!existing.has(`PX-${n}`)) free.push(n);
  }
  if (free.length === 0) throw new Error('No free PX reference available');
  const pick = free[Math.floor(Math.random() * free.length)];
  return `PX-${pick}`;
}

function isExpediente(value: unknown): value is Expediente {
  if (!value || typeof value !== 'object') return false;
  const e = value as Partial<Expediente>;
  return (
    typeof e.referenceCode === 'string' &&
    QUOTE_REFERENCE_PATTERN.test(e.referenceCode) &&
    typeof e.createdAtIso === 'string' &&
    (e.estimatedPriceEur === null || typeof e.estimatedPriceEur === 'number') &&
    Array.isArray(e.photos)
  );
}

function normalizeExpediente(e: Expediente): Expediente {
  const serviceCategory = resolveServiceCategory(e.serviceCategory ?? null, e.tierId);
  const propertyType = resolvePropertyType(
    e.propertyType ?? null,
    e.roomsPresetId ?? 'piso-1-2',
    serviceCategory
  );
  return {
    ...e,
    serviceCategory,
    propertyType,
    originAccess: sanitizePropertyAccess(e.originAccess),
    destinationAccess: sanitizePropertyAccess(e.destinationAccess),
  };
}

/**
 * Local mock adapter for Phase 1. Persists expedientes in localStorage and
 * mirrors the async contract of the future Insforge repository.
 */
@Injectable({ providedIn: 'root' })
export class MockExpedienteRepository implements ExpedienteRepositoryPort {
  async list(): Promise<readonly Expediente[]> {
    return this.readAll().sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }

  async create(input: NewExpedienteInput): Promise<Expediente> {
    const all = this.readAll();
    const referenceCode = generateReferenceCode(new Set(all.map((e) => e.referenceCode)));
    const expediente: Expediente = {
      ...input,
      referenceCode,
      createdAtIso: new Date().toISOString(),
      reviewRequest: null,
    };
    this.writeAll([...all, expediente]);
    return expediente;
  }

  async update(expediente: Expediente): Promise<void> {
    const all = this.readAll();
    const idx = all.findIndex((e) => e.referenceCode === expediente.referenceCode);
    if (idx < 0) throw new Error(`Expediente ${expediente.referenceCode} not found`);
    const next = [...all];
    next[idx] = expediente;
    this.writeAll(next);
  }

  private readAll(): Expediente[] {
    try {
      const raw = window.localStorage.getItem(EXPEDIENTES_STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isExpediente).map(normalizeExpediente);
    } catch {
      return [];
    }
  }

  private writeAll(items: readonly Expediente[]): void {
    try {
      window.localStorage.setItem(EXPEDIENTES_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in mock phase
    }
  }
}
