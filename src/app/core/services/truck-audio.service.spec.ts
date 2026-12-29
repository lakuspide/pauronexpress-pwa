import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { TruckAudioService } from './truck-audio.service';

describe('TruckAudioService', () => {
  beforeEach(() => {
    window.localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('toggles mute and persists preference in localStorage', () => {
    const audio = TestBed.inject(TruckAudioService);
    expect(audio.muted()).toBe(false);
    audio.toggleMute();
    expect(audio.muted()).toBe(true);
    expect(window.localStorage.getItem('pauronexpress_sound_muted_v2')).toBe('true');
  });

  it('plays UI feedback safely with silent fallback in headless/jsdom', () => {
    const audio = TestBed.inject(TruckAudioService);
    expect(() => {
      audio.playClick();
      audio.playToggle(true);
      audio.playSuccess();
    }).not.toThrow();
  });
});
