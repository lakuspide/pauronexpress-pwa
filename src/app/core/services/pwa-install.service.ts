import { Injectable, computed, signal } from '@angular/core';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: readonly string[];
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type PwaInstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

@Injectable({ providedIn: 'root' })
export class PwaInstallService {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private readonly _hasNativePrompt = signal<boolean>(false);
  private readonly _installed = signal<boolean>(this.detectStandalone());
  private readonly _isIos = signal<boolean>(this.detectIos());
  private readonly _outcome = signal<PwaInstallOutcome | null>(null);

  readonly hasNativePrompt = this._hasNativePrompt.asReadonly();
  readonly installed = this._installed.asReadonly();
  readonly isIos = this._isIos.asReadonly();
  readonly outcome = this._outcome.asReadonly();

  readonly showIosGuide = computed(() => this._isIos() && !this._installed() && !this._hasNativePrompt());

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.deferredPrompt = event as BeforeInstallPromptEvent;
      this._hasNativePrompt.set(true);
    });
    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this._hasNativePrompt.set(false);
      this._installed.set(true);
      this._outcome.set('accepted');
    });
  }

  private detectStandalone(): boolean {
    if (typeof window === 'undefined') return false;
    const displayMatch =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches;
    const iosStandalone = Boolean(
      (window.navigator as unknown as { standalone?: boolean }).standalone
    );
    return displayMatch || iosStandalone;
  }

  private detectIos(): boolean {
    if (typeof window === 'undefined') return false;
    const ua = window.navigator.userAgent || '';
    return /iphone|ipad|ipod/i.test(ua);
  }

  async promptInstall(): Promise<PwaInstallOutcome> {
    if (!this.deferredPrompt) {
      this._outcome.set('unavailable');
      return 'unavailable';
    }
    try {
      await this.deferredPrompt.prompt();
      const { outcome } = await this.deferredPrompt.userChoice;
      this._outcome.set(outcome);
      if (outcome === 'accepted') {
        this._installed.set(true);
      }
      this.deferredPrompt = null;
      this._hasNativePrompt.set(false);
      return outcome;
    } catch {
      this._outcome.set('unavailable');
      return 'unavailable';
    }
  }
}
