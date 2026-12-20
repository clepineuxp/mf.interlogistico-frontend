import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { API_HOST } from '../../../configuration/api-host.token';
import { SessionStore } from '../../../shared/auth/session.store';
import { LoginPageComponent } from '../layouts/login-page.component';
import { loginResponse } from '../../../../../Tests/fixtures/api.fixtures';

describe('Login feature layout', (): void => {
  let fixture: ComponentFixture<LoginPageComponent>;
  let http: HttpTestingController;
  let router: Router;
  let element: HTMLElement;
  const host: string = 'https://localhost:7092';

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_HOST, useValue: host },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({ reason: 'expired', returnUrl: '/sesion' }),
            },
          },
        },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LoginPageComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });
  afterEach((): void => http.verify());

  it('shows a public login and validates empty fields without sending credentials', async (): Promise<void> => {
    expect(element.querySelector('h1')?.textContent).toContain('Iniciar sesión');
    expect(element.textContent).toContain('Tu sesión expiró');
    fixture.componentInstance.submit();
    await fixture.whenStable();
    expect(element.querySelectorAll('.ui-field-error')).toHaveLength(2);
    expect(element.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
    http.expectNone(`${host}/api/autenticacion/iniciar-sesion`);
  });

  it('toggles password visibility with a native non-submit button', async (): Promise<void> => {
    const button: HTMLButtonElement = element.querySelector('.password-toggle')!;
    expect(element.querySelector<HTMLInputElement>('#password')?.type).toBe('password');
    button.click();
    await fixture.whenStable();
    expect(element.querySelector<HTMLInputElement>('#password')?.type).toBe('text');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    button.click();
    await fixture.whenStable();
    expect(element.querySelector<HTMLInputElement>('#password')?.type).toBe('password');
  });

  it('sends the Spanish API contract, blocks duplicates and restores the protected destination', async (): Promise<void> => {
    fixture.componentInstance.form.setValue({
      username: 'operador.prueba',
      password: 'PruebaLogistica!2026',
    });
    element
      .querySelector<HTMLFormElement>('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.componentInstance.submit();
    await fixture.whenStable();
    const request: TestRequest = http.expectOne(`${host}/api/autenticacion/iniciar-sesion`);
    expect(request.request.body).toEqual({
      nombreUsuario: 'operador.prueba',
      contrasena: 'PruebaLogistica!2026',
    });
    expect(element.querySelector<HTMLButtonElement>('.login-submit')?.disabled).toBe(true);
    expect(element.querySelector<HTMLButtonElement>('.login-submit')?.type).toBe('submit');
    request.flush(loginResponse());
    await fixture.whenStable();
    expect(TestBed.inject(SessionStore).isAuthenticated()).toBe(true);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/sesion');
    expect(fixture.componentInstance.form.controls.password.value).toBe('');
    expect(fixture.componentInstance.pending()).toBe(false);
  });

  it.each([401, 429, 503])(
    'shows a useful error and permits retrying: %s',
    async (status: number): Promise<void> => {
      fixture.componentInstance.form.setValue({
        username: 'operador.prueba',
        password: 'incorrecta',
      });
      fixture.componentInstance.submit();
      http
        .expectOne(`${host}/api/autenticacion/iniciar-sesion`)
        .flush({}, { status, statusText: 'Rejected' });
      await fixture.whenStable();
      expect(element.querySelector('[role="alert"]')).not.toBeNull();
      expect(fixture.componentInstance.pending()).toBe(false);
      expect(TestBed.inject(SessionStore).isAuthenticated()).toBe(false);
      fixture.componentInstance.submit();
      http.expectOne(`${host}/api/autenticacion/iniciar-sesion`).flush(loginResponse());
      await fixture.whenStable();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/sesion');
    },
  );

  it('cancels in-flight login requests when leaving the page', (): void => {
    fixture.componentInstance.form.setValue({
      username: 'operador.prueba',
      password: 'incorrecta',
    });
    fixture.componentInstance.submit();
    const request: TestRequest = http.expectOne(`${host}/api/autenticacion/iniciar-sesion`);
    fixture.destroy();
    expect(request.cancelled).toBe(true);
  });
});
