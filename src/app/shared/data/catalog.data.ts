import type {
  CustomerReview,
  DisplacementEstimate,
  ExtraServiceDef,
  OfferRoute,
  PropertyType,
  PropertyTypeDef,
  RoomPresetDef,
  RoomPresetId,
  RoutePlace,
  RouteStats,
  ServiceCategory,
  TariffZoneId,
  TierId,
} from '../../core/domain/trip.models';

export const BARCELONA_HUB_ORIGIN: RoutePlace = {
  id: 'hub-barcelona',
  name: 'Barcelona',
  label: 'Barcelona',
  province: 'Barcelona',
  region: 'peninsula',
  x: 275,
  y: 125,
  lat: 41.3874,
  lon: 2.1686,
};

export const EXTRA_SERVICES: readonly ExtraServiceDef[] = [
  {
    id: 'montaje',
    name: 'Montaje y Desmontaje',
    shortTag: 'Montaje de muebles',
    subtitle: 'Muebles y electrodomésticos',
  },
  {
    id: 'pintura',
    name: 'Pintura y Acondicionamiento',
    shortTag: 'Pintura / Acondicionamiento',
    subtitle: 'Deja tu piso listo',
  },
  {
    id: 'reformas',
    name: 'Apoyo en Reformas',
    shortTag: 'Apoyo en reformas',
    subtitle: 'Movimiento y protección de enseres',
  },
  {
    id: 'embalaje',
    name: 'Embalaje y Vaciado',
    shortTag: 'Embalaje y vaciado',
    subtitle: 'Cajas, protección y retirada',
  },
  {
    id: 'logistica-comercial',
    name: 'Mudanza Comercial y Oficinas',
    shortTag: 'Logística comercial / oficinas',
    subtitle: 'Puestos, archivos y horario fuera de jornada',
  },
  {
    id: 'plataforma-elevadora',
    name: 'Plataforma elevadora',
    shortTag: 'Plataforma elevadora',
    subtitle: 'Plataforma por fachada para plantas altas',
  },
] as const;

export const ROOM_PRESETS: readonly RoomPresetDef[] = [
  { id: 'piso-1-2', volumeM3: 14 },
  { id: 'piso-3-4', volumeM3: 26 },
] as const;

/** Maps the sketch property types onto the existing volume/surcharge presets. */
export const PROPERTY_TYPES: readonly PropertyTypeDef[] = [
  { id: 'piso-pequeno', roomsPresetId: 'piso-1-2', icon: 'apartment' },
  { id: 'piso-mediano', roomsPresetId: 'piso-1-2', icon: 'apartment' },
  { id: 'piso-grande', roomsPresetId: 'piso-3-4', icon: 'home' },
  { id: 'chalet', roomsPresetId: 'piso-3-4', icon: 'home' },
  { id: 'comercial', roomsPresetId: 'piso-3-4', icon: 'building' },
] as const;

export const HOME_PROPERTY_TYPES: readonly PropertyType[] = [
  'piso-pequeno',
  'piso-mediano',
  'piso-grande',
  'chalet',
] as const;

export const COMMERCIAL_PROPERTY_TYPES: readonly PropertyType[] = ['comercial'] as const;

export function propertyTypesForCategory(
  category: ServiceCategory | null
): readonly PropertyType[] {
  if (category === 'hogar') return HOME_PROPERTY_TYPES;
  if (category === 'comercial') return COMMERCIAL_PROPERTY_TYPES;
  return [];
}

export function tierForCategory(category: ServiceCategory | null): TierId {
  return category === 'comercial' ? 'mudanza-comercial' : 'mudanza-hogar';
}

export function roomsPresetForProperty(propertyType: PropertyType | null): RoomPresetId {
  if (!propertyType) return 'piso-1-2';
  return PROPERTY_TYPES.find((p) => p.id === propertyType)?.roomsPresetId ?? 'piso-1-2';
}

export function propertyVolumeM3(propertyType: PropertyType | null): number | null {
  if (!propertyType) return null;
  const presetId = roomsPresetForProperty(propertyType);
  return ROOM_PRESETS.find((p) => p.id === presetId)?.volumeM3 ?? null;
}

export function resolveServiceCategory(
  category: ServiceCategory | null,
  tierId: TierId
): ServiceCategory {
  return category ?? (tierId === 'mudanza-comercial' ? 'comercial' : 'hogar');
}

export function resolvePropertyType(
  propertyType: PropertyType | null,
  roomsPresetId: RoomPresetId,
  category: ServiceCategory
): PropertyType {
  if (propertyType) return propertyType;
  if (category === 'comercial') return 'comercial';
  return roomsPresetId === 'piso-3-4' ? 'piso-grande' : 'piso-pequeno';
}

export const OFFER_ROUTES: readonly OfferRoute[] = [
  {
    id: 'bcn-madrid',
    routeTitle: 'Barcelona → Madrid',
    areaSubtitle: 'Centro / Área Met.',
    badgeText: 'Corredor rápido',
    transitInfo: 'Tránsito est. 8-10 h · Salidas diarias directo',
    requiresFerry: false,
    categories: ['peninsula', 'comercial'],
    imageUrl: '/assets/webp/madrid.webp',
    imageAlt: 'Ruta de mudanza PAURONEXPRESS desde Barcelona hasta Madrid, Puerta de Alcalá',
    imageWidth: 1152,
    imageHeight: 864,
    destinationPlace: {
      id: 'offer-madrid',
      name: 'Madrid',
      label: 'Madrid',
      province: 'Madrid',
      region: 'peninsula',
      x: 162,
      y: 152,
      lat: 40.4168,
      lon: -3.7038,
    },
  },
  {
    id: 'bcn-baleares',
    routeTitle: 'Barcelona → Baleares',
    areaSubtitle: 'Mallorca / Ibiza',
    badgeText: 'Incluye gestión ferry',
    transitInfo: 'Ferry nocturno 8 h · Embarque directo puerto BCN',
    requiresFerry: true,
    categories: ['baleares'],
    imageUrl: '/assets/webp/palma-baleares.webp',
    imageAlt: 'Ruta de mudanza PAURONEXPRESS en ferry desde Barcelona hasta Palma de Mallorca, Baleares',
    imageWidth: 1152,
    imageHeight: 864,
    destinationPlace: {
      id: 'offer-baleares-palma',
      name: 'Palma de Mallorca',
      label: 'Palma de Mallorca, Illes Balears',
      province: 'Illes Balears',
      region: 'baleares',
      x: 321,
      y: 166,
      lat: 39.5696,
      lon: 2.6502,
    },
  },
  {
    id: 'bcn-valencia',
    routeTitle: 'Barcelona → Valencia',
    areaSubtitle: 'Com. Valenciana',
    badgeText: 'Arco mediterráneo',
    transitInfo: 'Tránsito est. 4-6 h · Salidas diarias exprés',
    requiresFerry: false,
    categories: ['peninsula', 'comercial'],
    imageUrl: '/assets/webp/valencia.webp',
    imageAlt: 'Ruta de mudanza PAURONEXPRESS desde Barcelona hasta Valencia, Ciudad de las Artes y las Ciencias',
    imageWidth: 1152,
    imageHeight: 864,
    destinationPlace: {
      id: 'offer-valencia',
      name: 'Valencia',
      label: 'Valencia',
      province: 'Valencia',
      region: 'peninsula',
      x: 226,
      y: 178,
      lat: 39.4699,
      lon: -0.3763,
    },
  },
  {
    id: 'bcn-pais-vasco',
    routeTitle: 'Barcelona → País Vasco',
    areaSubtitle: 'Bilbao / Donostia',
    badgeText: 'Ruta norte',
    transitInfo: 'Tránsito est. 8-12 h · Salidas regulares',
    requiresFerry: false,
    categories: ['peninsula', 'comercial'],
    imageUrl: '/assets/webp/bilbao.webp',
    imageAlt: 'Ruta de mudanza PAURONEXPRESS desde Barcelona hasta Bilbao, País Vasco',
    imageWidth: 1152,
    imageHeight: 864,
    destinationPlace: {
      id: 'offer-pais-vasco-bilbao',
      name: 'Bilbao',
      label: 'Bilbao, Bizkaia',
      province: 'Bizkaia',
      region: 'peninsula',
      x: 177,
      y: 74,
      lat: 43.263,
      lon: -2.935,
    },
  },
  {
    id: 'bcn-zaragoza',
    routeTitle: 'Barcelona → Zaragoza',
    areaSubtitle: 'Aragón · Eje A-2',
    badgeText: 'Corredor A-2',
    transitInfo: 'Tránsito est. 3-4 h · Salidas regulares',
    requiresFerry: false,
    categories: ['peninsula', 'comercial'],
    imageUrl: '/assets/webp/zaragoza.webp',
    imageAlt: 'Ruta de mudanza PAURONEXPRESS desde Barcelona hasta Zaragoza, Basílica del Pilar',
    imageWidth: 1152,
    imageHeight: 864,
    destinationPlace: {
      id: 'offer-zaragoza',
      name: 'Zaragoza',
      label: 'Zaragoza',
      province: 'Zaragoza',
      region: 'peninsula',
      x: 214,
      y: 118,
      lat: 41.6488,
      lon: -0.8891,
    },
  },
  {
    id: 'bcn-sevilla',
    routeTitle: 'Barcelona → Sevilla',
    areaSubtitle: 'Andalucía',
    badgeText: 'Ruta sur',
    transitInfo: 'Tránsito est. 12-16 h · Salidas semanales',
    requiresFerry: false,
    categories: ['peninsula'],
    imageUrl: '/assets/webp/sevilla.webp',
    imageAlt: 'Ruta de mudanza PAURONEXPRESS desde Barcelona hasta Sevilla, Andalucía',
    imageWidth: 1152,
    imageHeight: 864,
    destinationPlace: {
      id: 'offer-sevilla',
      name: 'Sevilla',
      label: 'Sevilla',
      province: 'Sevilla',
      region: 'peninsula',
      x: 118,
      y: 235,
      lat: 37.3891,
      lon: -5.9845,
    },
  },
] as const;

/** Real testimonials published on pauronexpress.es. No aggregate score is claimed. */
export const CUSTOMER_REVIEWS: readonly CustomerReview[] = [
  {
    id: 'rev-marta',
    author: 'Marta R.',
    badge: 'Barcelona → Valencia',
    rating: 5,
    comment:
      'Nos mudamos de Gràcia a Valencia y no se rompió ni un vaso. Puntuales, amables y el precio fue el que nos dijeron.',
  },
  {
    id: 'rev-jordi',
    author: 'Jordi P.',
    badge: 'Barcelona → Palma',
    rating: 5,
    comment:
      'Llevar toda la casa a Mallorca me daba pánico. Se encargaron del barco y de todo. Llegó el día previsto.',
  },
  {
    id: 'rev-eixample',
    author: 'Clínica Eixample',
    badge: 'Barcelona → Madrid',
    rating: 5,
    comment:
      'Trasladaron nuestra oficina de 12 puestos en un fin de semana. El lunes abrimos con todo montado.',
  },
] as const;

export const SPAIN_PLACES: readonly RoutePlace[] = [
  BARCELONA_HUB_ORIGIN,
  { id: 'madrid', name: 'Madrid', label: 'Madrid', province: 'Madrid', region: 'peninsula', x: 162, y: 152, lat: 40.4168, lon: -3.7038 },
  { id: 'valencia', name: 'Valencia', label: 'Valencia', province: 'Valencia', region: 'peninsula', x: 226, y: 178, lat: 39.4699, lon: -0.3763 },
  { id: 'zaragoza', name: 'Zaragoza', label: 'Zaragoza', province: 'Zaragoza', region: 'peninsula', x: 214, y: 118, lat: 41.6488, lon: -0.8891 },
  { id: 'sevilla', name: 'Sevilla', label: 'Sevilla', province: 'Sevilla', region: 'peninsula', x: 118, y: 235, lat: 37.3891, lon: -5.9845 },
  { id: 'malaga', name: 'Málaga', label: 'Málaga', province: 'Málaga', region: 'peninsula', x: 146, y: 256, lat: 36.7213, lon: -4.4214 },
  { id: 'bilbao', name: 'Bilbao', label: 'Bilbao, Bizkaia', province: 'Bizkaia', region: 'peninsula', x: 177, y: 74, lat: 43.263, lon: -2.935 },
  { id: 'palma', name: 'Palma de Mallorca', label: 'Palma de Mallorca, Illes Balears', province: 'Illes Balears', region: 'baleares', x: 321, y: 166, lat: 39.5696, lon: 2.6502 },
  { id: 'ibiza', name: 'Ibiza', label: 'Ibiza, Illes Balears', province: 'Illes Balears', region: 'baleares', x: 298, y: 185, lat: 38.9067, lon: 1.4206 },
  { id: 'menorca', name: 'Menorca', label: 'Menorca (Maó), Illes Balears', province: 'Illes Balears', region: 'baleares', x: 354, y: 153, lat: 39.8885, lon: 4.2658 },
  { id: 'santiago', name: 'Santiago de Compostela', label: 'Santiago de Compostela, A Coruña', province: 'A Coruña', region: 'peninsula', x: 69, y: 84, lat: 42.8782, lon: -8.5448 },
  { id: 'vigo', name: 'Vigo', label: 'Vigo, Pontevedra', province: 'Pontevedra', region: 'peninsula', x: 64, y: 102, lat: 42.2406, lon: -8.7207 },
  { id: 'alicante', name: 'Alicante', label: 'Alicante', province: 'Alicante', region: 'peninsula', x: 224, y: 210, lat: 38.3452, lon: -0.481 },
  { id: 'murcia', name: 'Murcia', label: 'Murcia', province: 'Murcia', region: 'peninsula', x: 210, y: 224, lat: 37.9922, lon: -1.1307 },
  { id: 'girona', name: 'Girona', label: 'Girona', province: 'Girona', region: 'peninsula', x: 280, y: 102, lat: 41.9794, lon: 2.8214 },
  { id: 'tarragona', name: 'Tarragona', label: 'Tarragona', province: 'Tarragona', region: 'peninsula', x: 256, y: 134, lat: 41.1189, lon: 1.2445 },
  { id: 'lleida', name: 'Lleida', label: 'Lleida', province: 'Lleida', region: 'peninsula', x: 244, y: 112, lat: 41.6176, lon: 0.62 },
  { id: 'donostia', name: 'San Sebastián', label: 'San Sebastián, Gipuzkoa', province: 'Gipuzkoa', region: 'peninsula', x: 194, y: 74, lat: 43.3183, lon: -1.9812 },
  { id: 'granada', name: 'Granada', label: 'Granada', province: 'Granada', region: 'peninsula', x: 168, y: 242, lat: 37.1773, lon: -3.5986 },
  { id: 'valladolid', name: 'Valladolid', label: 'Valladolid', province: 'Valladolid', region: 'peninsula', x: 140, y: 116, lat: 41.6523, lon: -4.7245 },
] as const;

const CATALUNYA_PATTERN = /\b(catalunya|cataluna|barcelona|girona|lleida|tarragona|hospitalet|badalona|sabadell|terrassa)\b/i;
const BALEARES_PATTERN = /\b(balears|baleares|mallorca|menorca|ibiza|eivissa|formentera|mao|palma de mallorca)\b/i;
const CANARIAS_PATTERN = /\b(canarias|tenerife|gran canaria|las palmas|lanzarote|fuerteventura|la gomera|gomera|el hierro|la palma(?!\s+(?:de\b|del\b|d['’])))\b/i;
const CATALUNYA_PROVINCES: ReadonlySet<string> = new Set([
  'Barcelona',
  'Girona',
  'Lleida',
  'Tarragona',
]);

export function normalizeEs(text: string): string {
  return text
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function isCanariasText(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  if (/^(35|38)\d{3}$/.test(clean)) return true;
  return CANARIAS_PATTERN.test(normalizeEs(clean));
}

export function isBalearesText(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  if (/^07\d{3}$/.test(clean)) return true;
  const normalized = normalizeEs(clean);
  if (normalized === 'palma' || normalized.startsWith('palma,')) return true;
  return BALEARES_PATTERN.test(normalized);
}

export function isCatalunyaText(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  if (/^(08|17|25|43)\d{3}$/.test(clean)) return true;
  return CATALUNYA_PATTERN.test(normalizeEs(clean));
}

export function searchLocalPlaces(query: string): readonly RoutePlace[] {
  const q = normalizeEs(query);
  if (q.length < 2) return [];
  return SPAIN_PLACES.filter(
    (p) => normalizeEs(p.name).includes(q) || normalizeEs(p.province).includes(q)
  ).slice(0, 6);
}

/** Maps mainland postcode prefixes to an existing reference place for orientative km. */
const CP_PREFIX_PLACE_ID: Readonly<Record<string, string>> = {
  '01': 'bilbao',
  '02': 'valencia',
  '03': 'alicante',
  '04': 'granada',
  '05': 'valladolid',
  '06': 'sevilla',
  '07': 'palma',
  '08': 'hub-barcelona',
  '09': 'valladolid',
  '10': 'sevilla',
  '11': 'sevilla',
  '12': 'valencia',
  '13': 'madrid',
  '14': 'sevilla',
  '15': 'santiago',
  '16': 'madrid',
  '17': 'girona',
  '18': 'granada',
  '19': 'madrid',
  '20': 'donostia',
  '21': 'sevilla',
  '22': 'zaragoza',
  '23': 'granada',
  '24': 'valladolid',
  '25': 'lleida',
  '26': 'bilbao',
  '27': 'santiago',
  '28': 'madrid',
  '29': 'malaga',
  '30': 'murcia',
  '31': 'bilbao',
  '32': 'vigo',
  '33': 'bilbao',
  '34': 'valladolid',
  '36': 'vigo',
  '37': 'valladolid',
  '39': 'bilbao',
  '40': 'valladolid',
  '41': 'sevilla',
  '42': 'zaragoza',
  '43': 'tarragona',
  '44': 'zaragoza',
  '45': 'madrid',
  '46': 'valencia',
  '47': 'valladolid',
  '48': 'bilbao',
  '49': 'valladolid',
  '50': 'zaragoza',
  '51': 'malaga',
  '52': 'malaga',
};

function resolvePostalCode(clean: string): RoutePlace | null {
  if (!/^\d{5}$/.test(clean)) return null;
  const placeId = CP_PREFIX_PLACE_ID[clean.slice(0, 2)];
  if (!placeId) return null;
  return SPAIN_PLACES.find((p) => p.id === placeId) ?? null;
}

export function resolvePlaceFromText(text: string): RoutePlace | null {
  const clean = text.trim();
  const q = normalizeEs(clean);
  if (q.length < 2 || isCanariasText(q)) return null;
  const byPostalCode = resolvePostalCode(clean);
  if (byPostalCode) return byPostalCode;
  const exact = SPAIN_PLACES.find((p) => normalizeEs(p.name) === q || normalizeEs(p.label) === q);
  if (exact) return exact;
  return SPAIN_PLACES.find((p) => q.includes(normalizeEs(p.name))) ?? null;
}

function haversineKm(a: RoutePlace, b: RoutePlace, requiresFerry: boolean): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const straight = R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  if (straight < 1) return 12;
  return Math.max(12, Math.round(straight * (requiresFerry ? 1.12 : 1.23)));
}

export function computeRouteStats(
  pickup: string,
  destination: string,
  originPlace: RoutePlace | null,
  destinationPlace: RoutePlace | null
): RouteStats {
  const originLabel = pickup.trim();
  const destinationLabel = destination.trim();
  const hasOrigin = originLabel.length > 0;
  const hasDestination = destinationLabel.length > 0;
  const hasUnsupportedCanarias =
    (hasOrigin && isCanariasText(originLabel)) ||
    (hasDestination && isCanariasText(destinationLabel));

  const hasValidRoute = hasOrigin && hasDestination && !hasUnsupportedCanarias;
  const origin =
    hasOrigin && !isCanariasText(originLabel)
      ? originPlace ?? resolvePlaceFromText(originLabel)
      : null;
  const dest =
    hasDestination && !isCanariasText(destinationLabel)
      ? destinationPlace ?? resolvePlaceFromText(destinationLabel)
      : null;

  const originIsBaleares = origin ? origin.region === 'baleares' : isBalearesText(originLabel);
  const destIsBaleares = dest ? dest.region === 'baleares' : isBalearesText(destinationLabel);
  const requiresFerry =
    !hasUnsupportedCanarias &&
    ((hasOrigin && originIsBaleares) || (hasDestination && destIsBaleares));

  const distanceKm =
    !hasUnsupportedCanarias && origin && dest ? haversineKm(origin, dest, requiresFerry) : null;

  const originIsCatalunya = origin
    ? CATALUNYA_PROVINCES.has(origin.province)
    : isCatalunyaText(originLabel);
  const destIsCatalunya = dest
    ? CATALUNYA_PROVINCES.has(dest.province)
    : isCatalunyaText(destinationLabel);

  let tariffZone: TariffZoneId | null = null;
  if (hasValidRoute) {
    if (requiresFerry) {
      tariffZone = 'insular-1';
    } else if (originIsCatalunya && destIsCatalunya) {
      tariffZone = 'catalunya';
    } else if (distanceKm !== null) {
      tariffZone = distanceKm > 750 ? 'zona-2' : 'zona-1';
    }
  }

  return {
    hasOrigin,
    hasDestination,
    hasValidRoute,
    originLabel,
    destinationLabel,
    origin,
    dest,
    distanceKm,
    requiresFerry,
    tariffZone,
    hasUnsupportedCanarias,
  };
}

function roundEur(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export const DISPLACEMENT_RATES: Readonly<
  Record<Exclude<TariffZoneId, 'insular-1'>, { readonly ratePerKm: number; readonly roundTrip: boolean }>
> = {
  catalunya: { ratePerKm: 1.13, roundTrip: false },
  'zona-1': { ratePerKm: 0.79, roundTrip: true },
  'zona-2': { ratePerKm: 0.69, roundTrip: true },
};

/**
 * Kilometre-only oriented estimate. Never includes the move service, volume,
 * extras, urgent fees or any closed total. Balearics with ferry have no fixed
 * price in the UI and are flagged for direct contact.
 */
export function computeDisplacementEstimate(stats: RouteStats): DisplacementEstimate {
  if (!stats.hasValidRoute || stats.hasUnsupportedCanarias || !stats.tariffZone) {
    return {
      distanceKm: stats.distanceKm,
      tariffZone: null,
      ratePerKm: null,
      roundTrip: false,
      amountEur: null,
      requiresContact: false,
      requiresFerry: false,
    };
  }

  if (stats.tariffZone === 'insular-1') {
    return {
      distanceKm: stats.distanceKm,
      tariffZone: 'insular-1',
      ratePerKm: null,
      roundTrip: false,
      amountEur: null,
      requiresContact: true,
      requiresFerry: true,
    };
  }

  const rate = DISPLACEMENT_RATES[stats.tariffZone];
  const distanceKm = stats.distanceKm;
  const amountEur =
    distanceKm === null
      ? null
      : roundEur(distanceKm * rate.ratePerKm * (rate.roundTrip ? 2 : 1));

  return {
    distanceKm,
    tariffZone: stats.tariffZone,
    ratePerKm: rate.ratePerKm,
    roundTrip: rate.roundTrip,
    amountEur,
    requiresContact: false,
    requiresFerry: stats.requiresFerry,
  };
}
