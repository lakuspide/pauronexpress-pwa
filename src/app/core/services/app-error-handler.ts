import { Injectable, signal, type ErrorHandler } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AppErrorHandler implements ErrorHandler {
  private readonly _lastViewError = signal<string | null>(null);
  readonly lastViewError = this._lastViewError.asReadonly();

  handleError(error: unknown): void {
    const message = error instanceof Error ? error.message : 'Ha ocurrido un error inesperado.';
    this._lastViewError.set(message);
    console.error('[PauronExpress]', error);
  }

  clear(): void {
    this._lastViewError.set(null);
  }
}
