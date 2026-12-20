import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppComponent } from '../src/app/app.component';
import { appConfig } from '../src/app/app.config';
import { API_HOST } from '../src/app/configuration/api-host.token';
import { SessionStore } from '../src/app/shared/auth/session.store';
import { accessSession, parametersResponse, testUser } from './fixtures/api.fixtures';
import { cityResponses } from './fixtures/shipment.fixtures';

describe('Public quotation and login routes', (): void => {
  let http: HttpTestingController;
  const host: string = 'https://localhost:7092';
  beforeEach((): void => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_HOST, useValue: host },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach((): void => http.verify());

  it('uses the public quotation as home and redirects unknown routes', async (): Promise<void> => {
    const harness: RouterTestingHarness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/unknown');
    http.expectOne(`${host}/api/cotizaciones/parametros`).flush(parametersResponse);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Simula tu envio',
    );
    expect(harness.routeNativeElement?.querySelector('nav')?.textContent).toContain('Login');
    expect(TestBed.inject(Router).url).toBe('/');
    await harness.navigateByUrl('/login');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Iniciar sesión',
    );
    expect(harness.routeNativeElement?.querySelector('.skip-link')?.getAttribute('href')).toBe(
      '/login#main-content',
    );
  });

  it('protects the session route and preserves the destination for login', async (): Promise<void> => {
    const harness: RouterTestingHarness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/sesion');
    expect(TestBed.inject(Router).url).toContain('/login?returnUrl=');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Iniciar sesión',
    );
    TestBed.inject(SessionStore).set(accessSession());
    await harness.navigateByUrl('/sesion');
    http.expectOne(`${host}/api/autenticacion/sesion`).flush(testUser);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Mi sesión');
  });

  it('creates the application root without starting a feature unnecessarily', (): void => {
    expect(TestBed.createComponent(AppComponent).componentInstance).toBeInstanceOf(AppComponent);
  });

  it('protects shipment registration, restores its destination and loads catalogs with Bearer', async (): Promise<void> => {
    const harness: RouterTestingHarness = await RouterTestingHarness.create();
    const router: Router = TestBed.inject(Router);
    await harness.navigateByUrl('/envios/nuevo');
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/envios/nuevo');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Iniciar sesión',
    );
    TestBed.inject(SessionStore).set(accessSession());
    await harness.navigateByUrl('/envios/nuevo');
    const request: import('@angular/common/http/testing').TestRequest = http.expectOne(
      host + '/api/ciudades',
    );
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    request.flush(cityResponses);
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Registrar envío',
    );
    expect(harness.routeNativeElement?.querySelectorAll('app-shipment-contact')).toHaveLength(2);
  });
});
