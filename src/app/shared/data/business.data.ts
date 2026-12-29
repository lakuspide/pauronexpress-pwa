import type { BusinessService, CoverageGroup } from '../../core/domain/business.models';

export {
  BUSINESS_PROFILE,
  buildGoogleReviewUrl,
  type BusinessProfile,
  type BusinessService,
  type CoverageGroup,
} from '../../core/domain/business.models';

export const COVERAGE_GROUPS: readonly CoverageGroup[] = [
  { area: 'Cataluña y Aragón', destinations: 'Girona · Tarragona · Lleida · Zaragoza · Huesca' },
  { area: 'Levante y Murcia', destinations: 'Valencia · Alicante · Castellón · Murcia' },
  { area: 'Madrid y centro', destinations: 'Madrid · Toledo · Castilla-La Mancha · Castilla y León' },
  { area: 'Sur', destinations: 'Sevilla · Málaga · Granada · Cádiz · Córdoba' },
  { area: 'Norte y Galicia', destinations: 'Bilbao · Pamplona · Santander · A Coruña · Vigo' },
  { area: 'Baleares', destinations: 'Mallorca · Menorca · Ibiza · Formentera' },
] as const;

export const BUSINESS_SERVICES: readonly BusinessService[] = [
  {
    icon: 'home',
    title: 'Mudanzas de vivienda',
    text: 'Pisos, casas y áticos. Desmontamos, protegemos y montamos tus muebles en destino.',
  },
  {
    icon: 'building',
    title: 'Mudanzas de empresa',
    text: 'Oficinas, tiendas y locales con planificación para que pares el mínimo tiempo.',
  },
  {
    icon: 'truck',
    title: 'Transporte de mercancías',
    text: 'Muebles sueltos, electrodomésticos, palés y carga parcial con salidas regulares.',
  },
  {
    icon: 'ferry',
    title: 'Envíos a Baleares',
    text: 'Mallorca, Menorca, Ibiza y Formentera. Gestionamos el barco puerta a puerta.',
  },
  {
    icon: 'box',
    title: 'Embalaje profesional',
    text: 'Cajas reforzadas, mantas, film y protección especial para lo frágil y el arte.',
  },
  {
    icon: 'warehouse',
    title: 'Guardamuebles',
    text: 'Almacén seguro en el área de Barcelona por días, semanas o meses.',
  },
] as const;
