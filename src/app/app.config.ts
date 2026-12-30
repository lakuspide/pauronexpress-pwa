import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  ErrorHandler,
  isDevMode,
  provideBrowserGlobalErrorListeners,
  type ApplicationConfig,
} from '@angular/core';
import { provideRouter, withInMemoryScrolling, withViewTransitions } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { EXPEDIENTE_REPOSITORY } from './core/ports/expediente-repository.port';
import { PHOTO_STORAGE } from './core/ports/photo-storage.port';
import { AppErrorHandler } from './core/services/app-error-handler';
import { MockExpedienteRepository } from './shared/data/expediente-repository.mock';
import { IndexedDbPhotoStorage } from './shared/data/photo-storage.idb';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withViewTransitions()
    ),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    { provide: ErrorHandler, useClass: AppErrorHandler },
    { provide: EXPEDIENTE_REPOSITORY, useClass: MockExpedienteRepository },
    { provide: PHOTO_STORAGE, useClass: IndexedDbPhotoStorage },
  ],
};
