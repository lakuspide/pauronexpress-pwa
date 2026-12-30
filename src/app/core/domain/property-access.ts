import { LIFT_MODES, type LiftMode, type PropertyAccess } from './trip.models';

export const EMPTY_PROPERTY_ACCESS: PropertyAccess = { floor: '', lift: null };

const MAX_FLOOR_LENGTH = 60;

function isLiftMode(value: unknown): value is LiftMode {
  return typeof value === 'string' && (LIFT_MODES as readonly string[]).includes(value);
}

export function sanitizePropertyAccess(value: unknown): PropertyAccess {
  if (!value || typeof value !== 'object') return { ...EMPTY_PROPERTY_ACCESS };
  const raw = value as Partial<PropertyAccess>;
  const floor =
    typeof raw.floor === 'string' ? raw.floor.trim().slice(0, MAX_FLOOR_LENGTH) : '';
  const lift = isLiftMode(raw.lift) ? raw.lift : null;
  return { floor, lift };
}

export function isPropertyAccessSpecified(access: PropertyAccess): boolean {
  return access.floor.trim().length > 0 || access.lift !== null;
}

export function formatPropertyAccess(
  access: PropertyAccess,
  liftLabel: (lift: LiftMode) => string,
  unspecifiedLabel: string
): string {
  const floor = access.floor.trim();
  const lift = access.lift ? liftLabel(access.lift) : '';
  if (floor && lift) return `${floor} · ${lift}`;
  if (floor) return floor;
  if (lift) return lift;
  return unspecifiedLabel;
}
