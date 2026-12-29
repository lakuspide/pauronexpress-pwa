import { Injectable, signal } from '@angular/core';

const MUTE_KEY = 'pauronexpress_sound_muted_v2';

@Injectable({ providedIn: 'root' })
export class TruckAudioService {
  private ctx: AudioContext | null = null;
  private readonly _muted = signal<boolean>(this.readStoredMute());

  readonly muted = this._muted.asReadonly();

  private readStoredMute(): boolean {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
  }

  toggleMute(): void {
    const next = !this._muted();
    this._muted.set(next);
    try {
      window.localStorage.setItem(MUTE_KEY, String(next));
    } catch {
      // Ignore storage quota / privacy mode failures
    }
  }

  setMuted(value: boolean): void {
    this._muted.set(value);
    try {
      window.localStorage.setItem(MUTE_KEY, String(value));
    } catch {
      // Ignore storage errors
    }
  }

  private vibrate(pattern: number | number[]): void {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Silent fallback
      }
    }
  }

  playClick(): void {
    this.vibrate(8);
    if (this._muted()) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.03);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {
      // Silent fallback
    }
  }

  playToggle(active: boolean): void {
    this.vibrate(10);
    if (this._muted()) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(active ? 380 : 520, now);
      osc.frequency.exponentialRampToValueAtTime(active ? 640 : 300, now + 0.075);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // Silent fallback
    }
  }

  playSuccess(): void {
    this.vibrate([12, 20, 12]);
    if (this._muted()) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const start = now + i * 0.06;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.08, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.24);
      });
    } catch {
      // Silent fallback
    }
  }
}
