import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_HOST } from '../../../configuration/api-host.token';
import { AccessSession, SessionUser } from '../../../shared/auth/session';
import { SessionStore } from '../../../shared/auth/session.store';
import { safeReturnUrl } from '../domain/authentication';
import { AuthenticationService } from '../services/authentication.service';
import { loginResponse, testUser } from '../../../../../Tests/fixtures/api.fixtures';

describe('Login service and destinations', (): void => {
  let service: AuthenticationService;
  let http: HttpTestingController;
  const host: string = 'https://localhost:7092';
  beforeEach((): void => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_HOST, useValue: host },
      ],
    });
    service = TestBed.inject(AuthenticationService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach((): void => http.verify());

  it('maps login and session contracts to English frontend models', (): void => {
    service
      .login({ username: 'operador.prueba', password: 'password' })
      .subscribe((session: AccessSession): void => {
        expect(session.user).toEqual({
          id: 'test-user',
          username: 'operador.prueba',
          role: 'Operador',
        });
      });
    http.expectOne(`${host}/api/autenticacion/iniciar-sesion`).flush(loginResponse());
    service
      .getSession()
      .subscribe((user: SessionUser): void => expect(user.username).toBe('operador.prueba'));
    http.expectOne(`${host}/api/autenticacion/sesion`).flush(testUser);
  });

  it.each(['wrong-type', 'expired', 'invalid-date'])(
    'rejects an invalid authentication response: %s',
    (scenario: string): void => {
      service.login({ username: 'operador.prueba', password: 'password' }).subscribe({
        next: (): void => {
          throw new Error('Unexpected session');
        },
        error: (error: unknown): void => {
          expect(error).toBeInstanceOf(Error);
        },
      });
      http.expectOne(`${host}/api/autenticacion/iniciar-sesion`).flush({
        ...loginResponse(),
        tipoToken: scenario === 'wrong-type' ? 'Basic' : 'Bearer',
        fechaExpiracionUtc:
          scenario === 'invalid-date' ? 'invalid' : new Date(Date.now() - 1000).toISOString(),
      });
      expect(TestBed.inject(SessionStore).isAuthenticated()).toBe(false);
    },
  );

  it.each([
    null,
    '//external.example',
    'https://external.example',
    '/\\external.example',
    '/login?returnUrl=/sesion',
  ])('rejects an unsafe return destination: %s', (url: string | null): void => {
    expect(safeReturnUrl(url)).toBe('/');
  });
  it('preserves internal destinations', (): void => {
    expect(safeReturnUrl('/sesion')).toBe('/sesion');
  });
});
