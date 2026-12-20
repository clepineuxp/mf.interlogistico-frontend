import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { API_HOST } from '../src/app/configuration/api-host.token';
import { SessionStore } from '../src/app/shared/auth/session.store';
import { authInterceptor } from '../src/app/shared/http/auth.interceptor';
import { accessSession } from './fixtures/api.fixtures';

interface PublicEndpoint {
  method: string;
  path: string;
}

const publicEndpoints: PublicEndpoint[] = [
  { method: 'GET', path: '/api/cotizaciones/parametros' },
  { method: 'POST', path: '/api/cotizaciones' },
  { method: 'GET', path: '/api/estado' },
];

describe('Authentication interceptor', (): void => {
  let http: HttpTestingController;
  let client: HttpClient;
  let store: SessionStore;
  let router: Router;
  const host: string = 'https://localhost:7092';

  beforeEach((): void => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_HOST, useValue: host },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    store = TestBed.inject(SessionStore);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });
  afterEach((): void => {
    http.verify();
    vi.restoreAllMocks();
  });

  it('attaches JWT only to its backend and sends public requests anonymously without a session', (): void => {
    client.get(`${host}/api/estado`).subscribe();
    const anonymous: TestRequest = http.expectOne(`${host}/api/estado`);
    expect(anonymous.request.headers.has('Authorization')).toBe(false);
    anonymous.flush({});
    store.set(accessSession());
    client.get(`${host}/api/autenticacion/sesion`).subscribe();
    const authenticated: TestRequest = http.expectOne(`${host}/api/autenticacion/sesion`);
    expect(authenticated.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    authenticated.flush({});
    client.get('https://external.example/api').subscribe();
    const external: TestRequest = http.expectOne('https://external.example/api');
    expect(external.request.headers.has('Authorization')).toBe(false);
    external.flush({});
  });

  it('keeps login failures local to the form and does not attach an earlier JWT', (): void => {
    store.set(accessSession());
    client.post(`${host}/api/autenticacion/iniciar-sesion`, {}).subscribe({
      error: (error: HttpErrorResponse): void => {
        expect(error.status).toBe(401);
      },
    });
    const request: TestRequest = http.expectOne(`${host}/api/autenticacion/iniciar-sesion`);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(store.isAuthenticated()).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('clears a refused session and redirects to login on 401', (): void => {
    store.set(accessSession());
    client.get(`${host}/api/autenticacion/sesion`).subscribe({ error: (): void => undefined });
    http
      .expectOne(`${host}/api/autenticacion/sesion`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(store.expired()).toBe(true);
    expect(store.isAuthenticated()).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { reason: 'expired', returnUrl: '/' },
    });
  });

  it.each(['/api/autenticacion/sesion', '/api/cotizaciones/historial', '/api/cotizaciones'])(
    'redirects a protected request without a token on 401: %s',
    (path: string): void => {
      vi.spyOn(router, 'url', 'get').mockReturnValue('/sesion?tab=perfil');
      let errorReceived: boolean = false;
      client.get(`${host}${path}`).subscribe({
        error: (error: HttpErrorResponse): void => {
          errorReceived = true;
          expect(error.status).toBe(401);
        },
      });
      const request: TestRequest = http.expectOne(`${host}${path}`);
      expect(request.request.headers.has('Authorization')).toBe(false);
      request.flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(errorReceived).toBe(true);
      expect(store.isAuthenticated()).toBe(false);
      expect(store.expired()).toBe(true);
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/login'], {
        queryParams: { reason: 'expired', returnUrl: '/sesion?tab=perfil' },
      });
    },
  );

  it.each(['before sending', 'while pending'])(
    'redirects on 401 when the token expires %s',
    (timing: string): void => {
      const now: number = Date.now();
      store.set(accessSession('expiring-token', now + 1000));
      if (timing === 'before sending') {
        vi.spyOn(Date, 'now').mockReturnValue(now + 2000);
      }
      client.get(`${host}/api/autenticacion/sesion`).subscribe({ error: (): void => undefined });
      const request: TestRequest = http.expectOne(`${host}/api/autenticacion/sesion`);
      expect(request.request.headers.get('Authorization')).toBe(
        timing === 'before sending' ? null : 'Bearer expiring-token',
      );
      if (timing === 'while pending') {
        vi.spyOn(Date, 'now').mockReturnValue(now + 2000);
      }
      request.flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(store.getAccessToken()).toBeNull();
      expect(store.expired()).toBe(true);
      expect(router.navigate).toHaveBeenCalledWith(['/login'], {
        queryParams: { reason: 'expired', returnUrl: '/' },
      });
    },
  );

  it.each(publicEndpoints)(
    'keeps $method $path public without redirecting on 401',
    (endpoint: PublicEndpoint): void => {
      client.request(endpoint.method, `${host}${endpoint.path}`).subscribe({
        error: (): void => undefined,
      });
      const request: TestRequest = http.expectOne(`${host}${endpoint.path}`);
      expect(request.request.headers.has('Authorization')).toBe(false);
      request.flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(store.isAuthenticated()).toBe(false);
      expect(store.expired()).toBe(false);
      expect(router.navigate).not.toHaveBeenCalled();
    },
  );

  it.each(publicEndpoints)(
    'preserves the session when public $method $path returns 401',
    (endpoint: PublicEndpoint): void => {
      store.set(accessSession());
      client.request(endpoint.method, `${host}${endpoint.path}`).subscribe({
        error: (): void => undefined,
      });
      const request: TestRequest = http.expectOne(`${host}${endpoint.path}`);
      request.flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(store.getAccessToken()).toBe('test-access-token');
      expect(store.expired()).toBe(false);
      expect(router.navigate).not.toHaveBeenCalled();
    },
  );

  it('preserves a new session when an earlier anonymous request returns 401', (): void => {
    client.get(`${host}/api/autenticacion/sesion`).subscribe({ error: (): void => undefined });
    const request: TestRequest = http.expectOne(`${host}/api/autenticacion/sesion`);
    expect(request.request.headers.has('Authorization')).toBe(false);
    store.set(accessSession('new-session'));
    request.flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(store.getAccessToken()).toBe('new-session');
    expect(store.expired()).toBe(false);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('does not erase a newer session when a previous request fails', (): void => {
    store.set(accessSession('previous'));
    client.get(`${host}/api/autenticacion/sesion`).subscribe({ error: (): void => undefined });
    store.set(accessSession('current'));
    http
      .expectOne(`${host}/api/autenticacion/sesion`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(store.getAccessToken()).toBe('current');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('does not clear sessions for external errors or 403 responses', (): void => {
    store.set(accessSession());
    client.get('https://external.example/api').subscribe({ error: (): void => undefined });
    http
      .expectOne('https://external.example/api')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    client.get(`${host}/api/protegido`).subscribe({ error: (): void => undefined });
    http.expectOne(`${host}/api/protegido`).flush({}, { status: 403, statusText: 'Forbidden' });
    expect(store.isAuthenticated()).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
