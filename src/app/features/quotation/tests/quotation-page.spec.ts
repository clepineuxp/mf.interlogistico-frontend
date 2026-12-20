import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_HOST } from '../../../configuration/api-host.token';
import { QuoteDraft } from '../domain/quotation';
import { QuotationPageComponent } from '../layouts/quotation-page.component';
import { parametersResponse, quoteResponse } from '../../../../../Tests/fixtures/api.fixtures';

describe('Public quotation feature', (): void => {
  let fixture: ComponentFixture<QuotationPageComponent>;
  let http: HttpTestingController;
  let element: HTMLElement;
  const host: string = 'https://localhost:7092';
  const draft: QuoteDraft = {
    weight: '4',
    length: '0,4',
    width: '0.3',
    height: '0.2',
    declaredValue: '80000',
  };

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_HOST, useValue: host },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(QuotationPageComponent);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });
  afterEach((): void => http.verify());

  it('starts with a public quotation and Login in the header', async (): Promise<void> => {
    expect(element.querySelector('h1')?.textContent).toContain('Simula tu envio');
    expect(element.querySelector('nav')?.textContent).toContain('Login');
    expect(fixture.componentInstance.volume()).toBeNull();
    fixture.componentInstance.loadParameters();
    fixture.componentInstance.form.setValue(draft);
    fixture.componentInstance.submit();
    http.expectNone(`${host}/api/cotizaciones`);
    http.expectOne(`${host}/api/cotizaciones/parametros`).flush(parametersResponse);
    await fixture.whenStable();
    expect(fixture.componentInstance.estimate()?.total).toBe(54085.5);
    expect(fixture.componentInstance.volume()).toBe(0.024);
  });

  it('validates empty, invalid and excessive fields without requesting a quote', async (): Promise<void> => {
    http.expectOne(`${host}/api/cotizaciones/parametros`).flush(parametersResponse);
    fixture.componentInstance.submit();
    await fixture.whenStable();
    expect(element.querySelectorAll('.ui-field-error')).toHaveLength(5);
    fixture.componentInstance.form.setValue({ ...draft, weight: '1e3', declaredValue: '0' });
    await fixture.whenStable();
    expect(fixture.componentInstance.estimate()).toBeNull();
    fixture.componentInstance.form.setValue({ ...draft, length: '1.1', width: '1.1', height: '1' });
    await fixture.whenStable();
    expect(fixture.componentInstance.restriction()).toContain('volumen');
    fixture.componentInstance.submit();
    fixture.componentInstance.form.setValue({ ...draft, declaredValue: '1500001' });
    await fixture.whenStable();
    expect(fixture.componentInstance.restriction()).toContain('valor declarado');
    fixture.componentInstance.submit();
    http.expectNone(`${host}/api/cotizaciones`);
  });

  it('uses the authoritative server response and clears it when inputs change', async (): Promise<void> => {
    http.expectOne(`${host}/api/cotizaciones/parametros`).flush(parametersResponse);
    fixture.componentInstance.form.setValue(draft);
    await fixture.whenStable();
    element
      .querySelector<HTMLFormElement>('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.componentInstance.submit();
    await fixture.whenStable();
    expect(fixture.componentInstance.pending()).toBe(true);
    const request: TestRequest = http.expectOne(`${host}/api/cotizaciones`);
    expect(request.request.body).toEqual({
      peso: 4,
      largo: 0.4,
      ancho: 0.3,
      alto: 0.2,
      valorDeclarado: 80000,
    });
    request.flush({ ...quoteResponse, total: 60000 });
    await fixture.whenStable();
    expect(fixture.componentInstance.result()?.total).toBe(60000);
    expect(element.textContent).toContain('Cotización verificada');
    fixture.componentInstance.form.controls.weight.setValue('8');
    await fixture.whenStable();
    expect(fixture.componentInstance.confirmed()).toBeNull();
    expect(element.textContent).toContain('Estimación preliminar');
  });

  it('handles unavailable parameters and reloads them without losing the form', async (): Promise<void> => {
    http
      .expectOne(`${host}/api/cotizaciones/parametros`)
      .flush({}, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    expect(element.querySelector('[role="alert"]')).not.toBeNull();
    fixture.componentInstance.form.setValue(draft);
    fixture.componentInstance.loadParameters();
    http.expectOne(`${host}/api/cotizaciones/parametros`).flush(parametersResponse);
    await fixture.whenStable();
    expect(fixture.componentInstance.form.getRawValue()).toEqual(draft);
    expect(fixture.componentInstance.parametersError()).toBeNull();
  });

  it('shows controlled server errors and clears them after correcting the package', async (): Promise<void> => {
    http.expectOne(`${host}/api/cotizaciones/parametros`).flush(parametersResponse);
    fixture.componentInstance.form.setValue(draft);
    await fixture.whenStable();
    fixture.componentInstance.submit();
    http
      .expectOne(`${host}/api/cotizaciones`)
      .flush(
        { detail: 'El volumen supera el límite.' },
        { status: 422, statusText: 'Invalid package' },
      );
    await fixture.whenStable();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('volumen');
    fixture.componentInstance.form.controls.length.setValue('0.2');
    await fixture.whenStable();
    expect(fixture.componentInstance.requestError()).toBeNull();
  });

  it('cancels stale quotations after an edit and on page destruction', async (): Promise<void> => {
    http.expectOne(`${host}/api/cotizaciones/parametros`).flush(parametersResponse);
    fixture.componentInstance.form.setValue(draft);
    await fixture.whenStable();
    fixture.componentInstance.submit();
    const stale: TestRequest = http.expectOne(`${host}/api/cotizaciones`);
    fixture.componentInstance.form.controls.weight.setValue('8');
    await fixture.whenStable();
    expect(stale.cancelled).toBe(true);
    expect(fixture.componentInstance.pending()).toBe(false);
    fixture.componentInstance.submit();
    const pending: TestRequest = http.expectOne(`${host}/api/cotizaciones`);
    fixture.destroy();
    expect(pending.cancelled).toBe(true);
  });
});
