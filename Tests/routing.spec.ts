import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppComponent } from '../src/app/app.component';
import { appConfig } from '../src/app/app.config';

describe('Feature scaffolding', (): void => {
  beforeEach((): void => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
  });

  it('loads a public home, login placeholder and redirect for unknown routes', async (): Promise<void> => {
    const harness: RouterTestingHarness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/unknown');
    expect(TestBed.inject(Router).url).toBe('/');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Simula tu envio',
    );
    expect(harness.routeNativeElement?.querySelector('nav')?.textContent).toContain('Login');
    await harness.navigateByUrl('/login');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Iniciar sesión',
    );
    expect(harness.routeNativeElement?.querySelector('.skip-link')?.getAttribute('href')).toBe(
      '/login#main-content',
    );
  });

  it('creates the application root', (): void => {
    expect(TestBed.createComponent(AppComponent).componentInstance).toBeInstanceOf(AppComponent);
  });
});
