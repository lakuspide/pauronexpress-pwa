import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PwaInstallService } from './pwa-install.service';

describe('PwaInstallService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('returns unavailable when no beforeinstallprompt event was captured', async () => {
    const service = TestBed.inject(PwaInstallService);
    const outcome = await service.promptInstall();
    expect(outcome).toBe('unavailable');
  });

  it('captures beforeinstallprompt and resolves accepted outcome', async () => {
    const service = TestBed.inject(PwaInstallService);
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    const evt = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: 'accepted'; platform: string }>;
    };
    evt.prompt = promptSpy;
    evt.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' });

    window.dispatchEvent(evt);
    expect(service.hasNativePrompt()).toBe(true);

    const outcome = await service.promptInstall();
    expect(promptSpy).toHaveBeenCalledTimes(1);
    expect(outcome).toBe('accepted');
    expect(service.installed()).toBe(true);
  });
});
