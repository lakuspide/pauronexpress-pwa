import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { Expediente } from '../../core/domain/expediente.models';
import { buildExpedienteReviewUrl } from '../../core/domain/expediente-lifecycle';
import { formatPropertyAccess } from '../../core/domain/property-access';
import type { PropertyAccess } from '../../core/domain/trip.models';
import { LanguageService } from '../../core/i18n/language.service';
import { EXPEDIENTE_REPOSITORY } from '../../core/ports/expediente-repository.port';
import { AuthPortService } from '../../core/services/auth-port.service';
import { PwaInstallService } from '../../core/services/pwa-install.service';
import { TripDraftService } from '../../core/services/trip-draft.service';
import { TruckAudioService } from '../../core/services/truck-audio.service';
import { WhatsAppService } from '../../core/services/whatsapp.service';
import {
  EXTRA_SERVICES,
  resolvePropertyType,
  resolveServiceCategory,
} from '../../shared/data/catalog.data';
import { toNewExpedienteInput } from '../../shared/data/quote.adapter';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: 'app-quote-checkout',
  imports: [RouterLink],
  templateUrl: './quote-checkout.html',
})
export class QuoteCheckout {
  private readonly router = inject(Router);
  private readonly expedienteRepo = inject(EXPEDIENTE_REPOSITORY);
  private readonly whatsapp = inject(WhatsAppService);
  protected readonly draftService = inject(TripDraftService);
  protected readonly auth = inject(AuthPortService);
  protected readonly pwa = inject(PwaInstallService);
  protected readonly audio = inject(TruckAudioService);
  protected readonly lang = inject(LanguageService);

  protected readonly submitting = signal<boolean>(false);
  protected readonly savedExpediente = signal<Expediente | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly googleError = signal<string | null>(null);
  protected readonly formAttempted = signal<boolean>(false);
  protected readonly manualGuideOpen = signal<boolean>(false);
  protected readonly installFeedback = signal<string | null>(null);
  protected readonly whatsappOpened = signal<boolean>(false);

  protected readonly fullName = signal<string>(this.draftService.draft().customer.fullName);
  protected readonly phone = signal<string>(this.draftService.draft().customer.phone);
  protected readonly email = signal<string>(this.draftService.draft().customer.email);

  protected readonly categoryLabel = computed(() => {
    const d = this.draftService.draft();
    const category = resolveServiceCategory(d.serviceCategory, d.tierId);
    return this.lang.tr(`serviceCategory.${category}`);
  });
  protected readonly propertyLabel = computed(() => {
    const d = this.draftService.draft();
    const category = resolveServiceCategory(d.serviceCategory, d.tierId);
    const propertyType = resolvePropertyType(d.propertyType, d.roomsPresetId, category);
    return this.lang.tr(`propertyType.${propertyType}`);
  });
  protected readonly originAccessLabel = computed(() =>
    this.accessLabel(this.draftService.draft().originAccess)
  );
  protected readonly destinationAccessLabel = computed(() =>
    this.accessLabel(this.draftService.draft().destinationAccess)
  );
  protected readonly extrasLabel = computed(() => {
    const extras = this.draftService.draft().selectedExtras;
    if (extras.length === 0) return this.lang.tr('whatsapp.none');
    return extras
      .map((id) => {
        const def = EXTRA_SERVICES.find((e) => e.id === id);
        return def ? this.lang.tr(`extra.${def.id}`) : id;
      })
      .join(', ');
  });
  protected readonly dateLabel = computed(() => {
    const d = this.draftService.draft();
    const base =
      d.datePreference === 'urgente'
        ? this.lang.tr('date.urgent')
        : d.datePreference === 'elegir-fecha'
          ? d.customDate
          : this.lang.tr('date.thisWeek');
    const windowLabel =
      d.timeWindow === 'tarde' ? this.lang.tr('date.afternoon') : this.lang.tr('date.morning');
    return `${base} · ${windowLabel}`;
  });

  protected readonly fullNameError = computed(() =>
    this.fullName().trim().length >= 2 ? null : this.lang.tr('step4.nameError')
  );
  protected readonly phoneError = computed(() =>
    this.phone().replace(/\D/g, '').length >= 9 ? null : this.lang.tr('step4.phoneError')
  );
  protected readonly emailError = computed(() =>
    EMAIL_PATTERN.test(this.email().trim()) ? null : this.lang.tr('step4.emailError')
  );
  protected readonly formValid = computed(
    () => !this.fullNameError() && !this.phoneError() && !this.emailError()
  );

  protected readonly whatsappHref = computed(() => {
    const saved = this.savedExpediente();
    return saved ? this.whatsapp.buildUrl(saved, this.lang.language()) : '';
  });

  protected onFullNameInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.fullName.set(value);
    this.syncCustomer();
  }

  protected onPhoneInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.phone.set(value);
    this.syncCustomer();
  }

  protected onEmailInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.email.set(value);
    this.syncCustomer();
  }

  private syncCustomer(): void {
    this.draftService.setCustomer({
      fullName: this.fullName(),
      phone: this.phone(),
      email: this.email(),
    });
  }

  protected accessLabel(access: PropertyAccess): string {
    return formatPropertyAccess(
      access,
      (lift) => this.lang.tr(`access.lift.${lift}`),
      this.lang.tr('access.unspecified')
    );
  }

  protected async onGoogleSignIn(): Promise<void> {
    this.audio.unlock();
    this.googleError.set(null);
    try {
      await this.auth.signInWithGoogle();
      this.audio.playSuccess();
    } catch {
      this.googleError.set(this.lang.tr('common.error'));
    }
  }

  protected async onSaveQuote(): Promise<void> {
    this.audio.unlock();
    if (this.submitting() || this.savedExpediente()) return;
    this.formAttempted.set(true);
    this.saveError.set(null);
    if (
      !this.formValid() ||
      !this.draftService.routeStats().hasValidRoute ||
      !this.draftService.serviceConfigComplete()
    ) {
      this.audio.playClick();
      this.focusFirstInvalidField();
      return;
    }
    this.submitting.set(true);
    try {
      const input = toNewExpedienteInput(
        this.draftService.draft(),
        this.draftService.displacement(),
        this.auth.user()
      );
      const saved = await this.expedienteRepo.create(input);
      this.savedExpediente.set(saved);
      this.audio.playSuccess();
      this.revealSavedSummary();
    } catch {
      this.saveError.set(this.lang.tr('step4.saveError'));
    } finally {
      this.submitting.set(false);
    }
  }

  /** Brings the first invalid field into view and opens the keyboard on mobile. */
  private focusFirstInvalidField(): void {
    if (typeof document === 'undefined') return;
    const fieldId = this.fullNameError()
      ? 'checkout-full-name'
      : this.phoneError()
        ? 'checkout-phone'
        : this.emailError()
          ? 'checkout-email'
          : null;
    if (!fieldId) return;
    const field = document.getElementById(fieldId);
    if (!field) return;
    field.focus({ preventScroll: true });
    if (typeof field.scrollIntoView === 'function') {
      field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  /** The saved reference lives at the top of the page, so bring it back on screen. */
  private revealSavedSummary(): void {
    window.setTimeout(() => {
      const status = document.getElementById('checkout-saved-status');
      if (!status) return;
      if (typeof status.scrollIntoView === 'function') {
        status.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      status.focus({ preventScroll: true });
    }, 0);
  }

  protected reviewUrl(expediente: Expediente): string {
    return buildExpedienteReviewUrl(expediente);
  }

  protected async onInstallPwa(): Promise<void> {
    this.audio.playClick();
    if (this.pwa.hasNativePrompt()) {
      const outcome = await this.pwa.promptInstall();
      if (outcome === 'unavailable') {
        this.manualGuideOpen.set(true);
        return;
      }
      this.installFeedback.set(
        outcome === 'accepted'
          ? this.lang.tr('step4.pwaAccepted')
          : this.lang.tr('step4.pwaDismissed')
      );
      return;
    }
    this.manualGuideOpen.set(true);
  }

  /** Opens WhatsApp externally; never resets the draft or the saved expediente. */
  protected onOpenWhatsApp(event: Event): void {
    const saved = this.savedExpediente();
    if (!saved) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    this.audio.playClick();
    this.whatsapp.openSummary(saved, this.lang.language());
    this.whatsappOpened.set(true);
  }

  protected startNewTrip(): void {
    this.audio.playClick();
    this.draftService.reset();
    this.savedExpediente.set(null);
    this.whatsappOpened.set(false);
    this.formAttempted.set(false);
    this.fullName.set('');
    this.phone.set('');
    this.email.set('');
    void this.router.navigateByUrl('/');
  }
}
