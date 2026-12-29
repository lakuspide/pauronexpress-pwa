import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BUSINESS_PROFILE } from '../../core/domain/business.models';
import { LanguageService } from '../../core/i18n/language.service';
import { buildWhatsAppUrl } from '../../core/services/whatsapp.service';
import { TruckAudioService } from '../../core/services/truck-audio.service';
import { FAQ_ENTRIES, LEGAL_DOCUMENT_IDS } from '../../shared/data/faq.data';

@Component({
  selector: 'app-help',
  imports: [RouterLink],
  templateUrl: './help.html',
})
export class Help {
  private readonly audio = inject(TruckAudioService);
  protected readonly lang = inject(LanguageService);
  protected readonly profile = BUSINESS_PROFILE;
  protected readonly faqEntries = FAQ_ENTRIES;
  protected readonly legalIds = LEGAL_DOCUMENT_IDS;
  protected readonly serviceEntries = [
    { titleKey: 'help.service1Title', textKey: 'help.service1Text' },
    { titleKey: 'help.service2Title', textKey: 'help.service2Text' },
    { titleKey: 'help.service3Title', textKey: 'help.service3Text' },
    { titleKey: 'help.service4Title', textKey: 'help.service4Text' },
    { titleKey: 'help.service5Title', textKey: 'help.service5Text' },
    { titleKey: 'help.service6Title', textKey: 'help.service6Text' },
  ] as const;
  protected readonly openIds = signal<ReadonlySet<string>>(new Set());

  protected readonly telHref = `tel:${BUSINESS_PROFILE.phoneE164}`;
  protected readonly mailHref = `mailto:${BUSINESS_PROFILE.email}`;

  protected whatsappHref(): string {
    return buildWhatsAppUrl(this.lang.tr('help.whatsappMessage'));
  }

  protected isOpen(id: string): boolean {
    return this.openIds().has(id);
  }

  protected toggleFaq(id: string): void {
    this.audio.playClick();
    const next = new Set(this.openIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.openIds.set(next);
  }
}
