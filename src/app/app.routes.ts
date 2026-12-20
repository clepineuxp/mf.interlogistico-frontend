import { Routes } from '@angular/router';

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
  { path: '**', redirectTo: '' },
];
