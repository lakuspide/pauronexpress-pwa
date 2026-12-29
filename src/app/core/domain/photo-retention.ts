import type { Expediente } from './expediente.models';

export const PHOTO_RETENTION_DAYS = 15;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Server-side policy is mirrored here: photos expire 15 days after service close. */
export function computePhotoRetentionExpiresAt(closedAtIso: string): string {
  return new Date(new Date(closedAtIso).getTime() + PHOTO_RETENTION_DAYS * DAY_MS).toISOString();
}

export function shouldPurgePhotos(expediente: Expediente, nowIso: string): boolean {
  if (expediente.status !== 'servicio_finalizado') return false;
  if (expediente.hasIncident) return false;
  if (!expediente.photoRetentionExpiresAt) return false;
  if (expediente.photos.length === 0) return false;
  return new Date(expediente.photoRetentionExpiresAt).getTime() <= new Date(nowIso).getTime();
}
