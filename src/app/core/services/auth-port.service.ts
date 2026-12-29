import { Injectable, signal } from '@angular/core';
import type { AuthUser } from '../domain/trip.models';

/**
 * AuthPort contract ready for Insforge / Google OAuth in Phase 2.
 */
@Injectable({ providedIn: 'root' })
export class AuthPortService {
  private readonly _user = signal<AuthUser | null>(null);
  private readonly _loading = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);

  readonly user = this._user.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  async signInWithGoogle(): Promise<AuthUser> {
    this._loading.set(true);
    this._error.set(null);
    try {
      // Phase 2: replace with Insforge Google OAuth redirect / token exchange
      await new Promise<void>((resolve) => setTimeout(resolve, 450));
      const mockUser: AuthUser = {
        id: 'google-pending-insforge',
        displayName: 'Cliente PauronExpress',
        email: 'cliente@pauronexpress.local',
        provider: 'google',
      };
      this._user.set(mockUser);
      return mockUser;
    } catch {
      this._error.set('No se pudo iniciar sesión con Google. Inténtalo de nuevo.');
      throw new Error('Google sign-in failed');
    } finally {
      this._loading.set(false);
    }
  }

  signOut(): void {
    this._user.set(null);
    this._error.set(null);
  }
}
