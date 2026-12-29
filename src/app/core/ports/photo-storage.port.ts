import { InjectionToken } from '@angular/core';

/**
 * Binary storage port for compressed photos. Image bytes never enter the
 * global draft state or localStorage; only lightweight metadata does.
 */
export interface PhotoStoragePort {
  put(id: string, blob: Blob): Promise<void>;
  get(id: string): Promise<Blob | null>;
  delete(id: string): Promise<void>;
  deleteMany(ids: readonly string[]): Promise<void>;
}

export const PHOTO_STORAGE = new InjectionToken<PhotoStoragePort>('PHOTO_STORAGE');
