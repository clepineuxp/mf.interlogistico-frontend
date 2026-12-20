import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, throwError } from 'rxjs';
import { API_HOST } from '../../configuration/api-host.token';
import { SessionStore } from '../auth/session.store';

export const authInterceptor: HttpInterceptorFn = (
  request: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> => {
  const host: string = inject(API_HOST);
  const session: SessionStore = inject(SessionStore);
  const router: Router = inject(Router);
  const url: URL = new URL(request.url, host);
  const backendRequest: boolean = url.origin === host;
  const loginRequest: boolean = url.pathname === '/api/autenticacion/iniciar-sesion';
  const publicRequest: boolean =
    loginRequest ||
    (request.method === 'GET' &&
      (url.pathname === '/api/cotizaciones/parametros' || url.pathname === '/api/estado')) ||
    (request.method === 'POST' && url.pathname === '/api/cotizaciones');
  const token: string | null = backendRequest && !loginRequest ? session.getAccessToken() : null;
  const outgoing: HttpRequest<unknown> =
    token === null ? request : request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  return next(outgoing).pipe(
    catchError((error: unknown): Observable<never> => {
      if (
        backendRequest &&
        !publicRequest &&
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        (session.getAccessToken() === token || session.expired())
      ) {
        session.expire();
        void router.navigate(['/login'], {
          queryParams: { reason: 'expired', returnUrl: router.url },
        });
      }
      return throwError((): unknown => error);
    }),
  );
};
