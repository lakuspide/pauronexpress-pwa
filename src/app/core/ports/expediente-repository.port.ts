import { InjectionToken } from '@angular/core';
import type { Expediente, NewExpedienteInput } from '../domain/expediente.models';

/** Persistence port for saved quotes/services. Phase 2 binds a real backend. */
export interface ExpedienteRepositoryPort {
  list(): Promise<readonly Expediente[]>;
  create(input: NewExpedienteInput): Promise<Expediente>;
  update(expediente: Expediente): Promise<void>;
}

export const EXPEDIENTE_REPOSITORY = new InjectionToken<ExpedienteRepositoryPort>(
  'EXPEDIENTE_REPOSITORY'
);
