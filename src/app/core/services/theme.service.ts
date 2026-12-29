import { Injectable, signal } from '@angular/core';

const THEME_KEY = 'pauronexpress_theme_v2';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _isDark = signal<boolean>(this.readInitialTheme());
  readonly isDark = this._isDark.asReadonly();

  private readInitialTheme(): boolean {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  }

  toggle(): void {
    const next = !this._isDark();
    this._isDark.set(next);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', next);
    }
    try {
      window.localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }
}
