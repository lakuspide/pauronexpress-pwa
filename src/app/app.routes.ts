import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/trip-start/trip-start').then((m) => m.TripStart),
    title: 'PauronExpress — Mudanzas en Catalunya, Península y Baleares',
  },
  {
    path: 'servicio',
    loadComponent: () =>
      import('./features/service-config/service-config').then((m) => m.ServiceConfig),
    title: 'PauronExpress — Configura tu servicio',
  },
  {
    path: 'presupuesto',
    loadComponent: () =>
      import('./features/quote-config/quote-config').then((m) => m.QuoteConfig),
    title: 'PauronExpress — Tu presupuesto neto',
  },
  {
    path: 'cierre',
    loadComponent: () =>
      import('./features/quote-checkout/quote-checkout').then((m) => m.QuoteCheckout),
    title: 'PauronExpress — Resumen y cierre',
  },
  {
    path: 'mis-mudanzas',
    loadComponent: () => import('./features/my-moves/my-moves').then((m) => m.MyMoves),
    title: 'PauronExpress — Mis mudanzas',
  },
  {
    path: 'ayuda',
    loadComponent: () => import('./features/help/help').then((m) => m.Help),
    title: 'PauronExpress — Ayuda',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
