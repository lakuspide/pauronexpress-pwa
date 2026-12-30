import { describe, expect, it, vi } from 'vitest';
import type { Expediente } from '../domain/expediente.models';
import {
  WhatsAppService,
  buildExpedienteWhatsAppMessage,
  buildWhatsAppUrl,
} from './whatsapp.service';

function expediente(overrides: Partial<Expediente> = {}): Expediente {
  return {
    referenceCode: 'PX-4321',
    status: 'presupuesto_guardado',
    createdAtIso: '2026-12-01T09:00:00.000Z',
    estimatedPriceEur: 981.18,
    pickup: 'Barcelona',
    destination: 'Madrid',
    serviceCategory: 'hogar',
    propertyType: 'piso-pequeno',
    originAccess: { floor: '3º', lift: 'con-ascensor' },
    destinationAccess: { floor: 'Bajo', lift: 'ascensor-pequeno' },
    tierId: 'mudanza-hogar',
    selectedExtras: [],
    roomsPresetId: 'piso-1-2',
    datePreference: 'elegir-fecha',
    customDate: '2026-12-29',
    timeWindow: 'manana',
    customer: { fullName: 'Laura García', phone: '600123456', email: 'laura@example.com' },
    photos: [
      {
        id: 'photo-1',
        fileName: 'salon.jpg',
        mimeType: 'image/jpeg',
        width: 1280,
        height: 720,
        bytes: 100000,
        createdAtIso: '2026-12-01T09:05:00.000Z',
      },
      {
        id: 'photo-2',
        fileName: 'cocina.webp',
        mimeType: 'image/webp',
        width: 1280,
        height: 720,
        bytes: 80000,
        createdAtIso: '2026-12-01T09:06:00.000Z',
      },
    ],
    authUserId: null,
    closedAtIso: null,
    photoRetentionExpiresAt: null,
    hasIncident: false,
    reviewRequest: null,
    ...overrides,
  };
}

describe('WhatsApp summary message', () => {
  it('includes the PX reference, photo count and manual media note without auto-attaching', () => {
    const message = buildExpedienteWhatsAppMessage(expediente(), 'es');
    expect(message).toContain('PX-4321');
    expect(message).toContain('Barcelona → Madrid');
    expect(message).toContain('Acceso origen: 3º · Con ascensor');
    expect(message).toContain('Acceso destino: Bajo · Ascensor pequeño / montacargas');
    expect(message).toContain('Categoría: Hogar');
    expect(message).toContain('Tipo de inmueble: Piso pequeño');
    expect(message).toContain('Desplazamiento (estimación): 981,18 € (solo desplazamiento)');
    expect(message).toContain('El resto del servicio se cotiza en contacto directo con la empresa.');
    expect(message).toContain('Fotos registradas en la web: 2 (no se adjuntan automáticamente)');
    expect(message).toContain(
      'Enviaré fotos o vídeos adicionales manualmente en este chat citando la referencia PX-4321.'
    );
    expect(message).toContain('981,18 €');
    expect(message).toContain('Laura García');
    expect(message).not.toContain('Presupuesto neto');
    expect(message.toLowerCase()).not.toMatch(/iva|vat|impuest/);
  });

  it('uses localized access labels and unspecified fallback in ca and en', () => {
    const messageCa = buildExpedienteWhatsAppMessage(expediente(), 'ca');
    expect(messageCa).toContain('Accés origen: 3º · Amb ascensor');
    expect(messageCa).toContain('Accés destí: Bajo · Ascensor petit / muntacàrregues');
    const messageEn = buildExpedienteWhatsAppMessage(
      expediente({ originAccess: { floor: '', lift: null } }),
      'en'
    );
    expect(messageEn).toContain('Origin access: Not specified');
    expect(messageEn).toContain('Destination access: Bajo · Small lift / service hoist');
  });

  it('states that Balearic ferry displacement is quoted in direct contact without fixed price', () => {
    const message = buildExpedienteWhatsAppMessage(
      expediente({ destination: 'Palma de Mallorca', estimatedPriceEur: null }),
      'es'
    );
    expect(message).toContain('Desplazamiento (estimación): A consultar en contacto directo');
    expect(message).not.toContain('1.090');
  });

  it('builds an encoded wa.me URL for the real business number', () => {
    const message = buildExpedienteWhatsAppMessage(expediente(), 'es');
    const url = buildWhatsAppUrl(message);
    expect(url.startsWith('https://wa.me/34634139782?text=')).toBe(true);
    expect(url).toBe(`https://wa.me/34634139782?text=${encodeURIComponent(message)}`);
    expect(decodeURIComponent(url.split('text=')[1] ?? '')).toContain('PX-4321');
  });

  it('opens WhatsApp externally without resetting state', () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const service = new WhatsAppService();
    const exp = expediente();
    const url = service.openSummary(exp, 'es');
    expect(openSpy).toHaveBeenCalledWith(url, '_blank', 'noopener,noreferrer');
    expect(exp.referenceCode).toBe('PX-4321');
    expect(exp.photos).toHaveLength(2);
    openSpy.mockRestore();
  });
});
