export interface CoverageGroup {
  readonly area: string;
  readonly destinations: string;
}

export interface BusinessService {
  readonly icon: string;
  readonly title: string;
  readonly text: string;
}

export interface BusinessProfile {
  readonly brandName: string;
  readonly legalName: string;
  readonly taxId: string;
  readonly address: string;
  readonly tagline: string;
  readonly baseCity: string;
  readonly phoneDisplay: string;
  readonly phoneE164: string;
  readonly whatsappDigits: string;
  readonly email: string;
  readonly website: string;
  readonly coverageLine: string;
  /** Empty until Google Business Profile provides a Place ID. */
  readonly googlePlaceId: string;
  readonly googleReviewsSearchUrl: string;
  readonly fiscalDataPending: boolean;
}

/**
 * Real business data published on https://pauronexpress.es (reviewed 28/12/2026).
 * Fiscal identity and Google Business Place ID are not published there yet.
 */
export const BUSINESS_PROFILE: BusinessProfile = {
  brandName: 'Pauron Express',
  legalName: 'Cristian Teixeira Romero',
  taxId: '36579382R',
  address: 'Calle Destcallar 17, C Bajo, Centelles (Barcelona)',
  tagline: 'Tómate un respiro',
  baseCity: 'Barcelona',
  phoneDisplay: '634 13 97 82',
  phoneE164: '+34634139782',
  whatsappDigits: '34634139782',
  email: 'pauronexpress.teixeira@gmail.com',
  website: 'https://pauronexpress.es',
  coverageLine: 'Barcelona · Península · Baleares',
  googlePlaceId: '',
  googleReviewsSearchUrl: 'https://www.google.com/maps/search/?api=1&query=PAURONEXPRESS',
  fiscalDataPending: false,
};

/**
 * One-tap write-review endpoint when a Google Place ID exists; otherwise falls
 * back to the public Maps search so the link is never broken.
 */
export function buildGoogleReviewUrl(placeId: string = BUSINESS_PROFILE.googlePlaceId): string {
  const clean = placeId.trim();
  return clean
    ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(clean)}`
    : BUSINESS_PROFILE.googleReviewsSearchUrl;
}
