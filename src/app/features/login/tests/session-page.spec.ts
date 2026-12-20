import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { API_HOST } from '../../../configuration/api-host.token';
import { SessionStore } from '../../../shared/auth/session.store';
import { SessionPageComponent } from '../layouts/session-page.component';
import { accessSession, testUser } from '../../../../../Tests/fixtures/api.fixtures';

describe('Protected session layout', (): void => {
  let fixture: ComponentFixture<SessionPageComponent>;
  let http: HttpTestingController;
  let router: Router;
  const endpoint: string = 'https://localhost:7092/api/autenticacion/sesion';
  beforeEach((): void => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_HOST, useValue: 'https://localhost:7092' },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(SessionStore).set(accessSession());
    fixture = TestBed.createComponent(SessionPageComponent);
  });
  afterEach((): void => http.verify());

  it('loads the server session and logs out through the shared header', async (): Promise<void> => {
    fixture.componentInstance.load();
    http.expectOne(endpoint).flush(testUser);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Tu sesión está activa');
    element.querySelector<HTMLButtonElement>('nav button')!.click();
    await fixture.whenStable();
    expect(TestBed.inject(SessionStore).isAuthenticated()).toBe(false);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('shows errors and permits retrying', async (): Promise<void> => {
    http.expectOne(endpoint).flush({}, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).not.toBeNull();
    fixture.componentInstance.load();
    http.expectOne(endpoint).flush(testUser);
    await fixture.whenStable();
    expect(fixture.componentInstance.user()?.role).toBe('Operador');
  });

  it('redirects an expired session and cancels the pending request on destroy', async (): Promise<void> => {
    const request: import('@angular/common/http/testing').TestRequest = http.expectOne(endpoint);
    TestBed.inject(SessionStore).expire();
    await fixture.whenStable();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { reason: 'expired', returnUrl: '/sesion' },
    });
    fixture.destroy();
    expect(request.cancelled).toBe(true);
  });
});
