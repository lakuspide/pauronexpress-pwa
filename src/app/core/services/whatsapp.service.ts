import { Injectable } from '@angular/core';
import { BUSINESS_PROFILE } from '../domain/business.models';
import type { Expediente } from '../domain/expediente.models';
import { formatPropertyAccess } from '../domain/property-access';
import type { PropertyAccess } from '../domain/trip.models';
import type { Language } from '../i18n/language.types';
import { TRANSLATIONS } from '../i18n/translations';
import { resolvePropertyType, resolveServiceCategory } from '../../shared/data/catalog.data';

function formatAmount(amount: number, language: Language): string {
  const rounded = Math.round(amount * 100) / 100;
  const locale = language === 'ca' ? 'ca-ES' : language === 'en' ? 'en-GB' : 'es-ES';
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rounded);
}

/**
 * Builds the WhatsApp summary text. It always includes the saved PX reference,
 * states how many photos are registered and clarifies that photos are NOT
 * attached automatically and that extra media must be sent manually.
 */
export function buildExpedienteWhatsAppMessage(expediente: Expediente, language: Language = 'es'): string {
  const t = TRANSLATIONS[language];
  const lookup = (key: string): string => (t as Record<string, string>)[key] ?? key;
  const dateLabel =
    expediente.datePreference === 'urgente'
      ? lookup('date.urgent')
      : expediente.datePreference === 'elegir-fecha'
        ? expediente.customDate
        : lookup('date.thisWeek');
  const timeLabel =
    expediente.timeWindow === 'tarde' ? lookup('date.afternoon') : lookup('date.morning');
  const category = resolveServiceCategory(expediente.serviceCategory, expediente.tierId);
  const propertyType = resolvePropertyType(
    expediente.propertyType,
    expediente.roomsPresetId,
    category
  );
  const categoryLabel = lookup(`serviceCategory.${category}`);
  const propertyLabel = lookup(`propertyType.${propertyType}`);
  const extrasLabel =
    expediente.selectedExtras.length > 0
      ? expediente.selectedExtras.map((id) => lookup(`extra.${id}`)).join(', ')
      : lookup('whatsapp.none');
  const routeLabel =
    expediente.pickup && expediente.destination
      ? `${expediente.pickup} → ${expediente.destination}`
      : t['moves.routePending'];
  const displacementLabel =
    expediente.estimatedPriceEur === null
      ? t['whatsapp.displacementContact']
      : `${formatAmount(expediente.estimatedPriceEur, language)} € (${t['whatsapp.displacementOnly']})`;
  const accessLabel = (access: PropertyAccess): string =>
    formatPropertyAccess(
      access,
      (lift) => lookup(`access.lift.${lift}`),
      t['access.unspecified']
    );

  return [
    t['whatsapp.header'],
    '',
    `• ${t['whatsapp.reference']}: ${expediente.referenceCode}`,
    `• ${t['whatsapp.route']}: ${routeLabel}`,
    `• ${t['access.originSummary']}: ${accessLabel(expediente.originAccess)}`,
    `• ${t['access.destinationSummary']}: ${accessLabel(expediente.destinationAccess)}`,
    `• ${t['whatsapp.date']}: ${dateLabel} · ${timeLabel}`,
    `• ${t['whatsapp.category']}: ${categoryLabel}`,
    `• ${t['whatsapp.property']}: ${propertyLabel}`,
    `• ${t['whatsapp.extras']}: ${extrasLabel}`,
    `• ${t['whatsapp.displacement']}: ${displacementLabel}`,
    `• ${t['whatsapp.directQuote']}`,
    `• ${t['whatsapp.photosCount'].replace('{count}', String(expediente.photos.length))}`,
    `• ${t['whatsapp.manualMedia'].replace('{ref}', expediente.referenceCode)}`,
    `• ${t['whatsapp.contact']}: ${expediente.customer.fullName} · ${expediente.customer.phone} · ${expediente.customer.email}`,
  ].join('\n');
}

export function buildWhatsAppUrl(
  message: string,
  phoneDigits: string = BUSINESS_PROFILE.whatsappDigits
): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;
}

@Injectable({ providedIn: 'root' })
export class WhatsAppService {
  buildUrl(expediente: Expediente, language: Language = 'es'): string {
    return buildWhatsAppUrl(buildExpedienteWhatsAppMessage(expediente, language));
  }

  /** Opens WhatsApp in a new tab/app without touching draft or saved state. */
  openSummary(expediente: Expediente, language: Language = 'es'): string {
    const url = this.buildUrl(expediente, language);
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    return url;
  }
}
