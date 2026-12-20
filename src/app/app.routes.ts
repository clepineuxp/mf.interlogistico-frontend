import { Routes } from '@angular/router';
import { authGuard } from './features/login/services/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/quotation/layouts/quotation-page.component').then(
        (module: typeof import('./features/quotation/layouts/quotation-page.component')) =>
          module.QuotationPageComponent,
      ),
    title: 'Simula tu envio | Inter - Logistica',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/login/layouts/login-page.component').then(
        (module: typeof import('./features/login/layouts/login-page.component')) =>
          module.LoginPageComponent,
      ),
    title: 'Iniciar sesión | Inter - Logistica',
  },
  {
    path: 'sesion',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/login/layouts/session-page.component').then(
        (module: typeof import('./features/login/layouts/session-page.component')) =>
          module.SessionPageComponent,
      ),
    title: 'Mi sesión | Inter - Logistica',
  },
  {
    path: 'envios/nuevo',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/shipments/layouts/shipment-page.component').then(
        (module: typeof import('./features/shipments/layouts/shipment-page.component')) =>
          module.ShipmentPageComponent,
      ),
    title: 'Registrar envío | Inter - Logistica',
  },
  { path: '**', redirectTo: '' },
];
