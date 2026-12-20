import '@angular/common/locales/global/es-CO';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { By } from '@angular/platform-browser';
import { ShipmentCompletionComponent } from '../layouts/shipment-completion.component';
import { cityResponses } from '../../../../../Tests/fixtures/shipment.fixtures';
import { parametersResponse } from '../../../../../Tests/fixtures/api.fixtures';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../../../app.config';
import { API_HOST } from '../../../configuration/api-host.token';
import { SessionStore } from '../../../shared/auth/session.store';
import { accessSession } from '../../../../../Tests/fixtures/api.fixtures';
import { documentsResponse } from '../../../../../Tests/fixtures/document.fixtures';
import { DocumentPageComponent } from '../layouts/document-page.component';

describe('Protected shipment documents', (): void => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const host: string = 'https://localhost:7092';

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_HOST, useValue: host },
      ],
    });
    TestBed.inject(SessionStore).set(accessSession());
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });
  afterEach((): void => {
    http.verify();
    vi.restoreAllMocks();
  });

  async function open(
    path: string = '/envios/1000001/remesa',
  ): Promise<ShipmentCompletionComponent> {
    await harness.navigateByUrl(path, DocumentPageComponent);
    await harness.fixture.whenStable();
    return harness.fixture.debugElement.query(By.directive(ShipmentCompletionComponent))
      .componentInstance as ShipmentCompletionComponent;
  }

  it('renders the complete stored waybill and prints only after loading successfully', async (): Promise<void> => {
    const print: ReturnType<typeof vi.spyOn> = vi
      .spyOn(window, 'print')
      .mockImplementation((): void => {});
    const page: ShipmentCompletionComponent = await open();
    page.print();
    expect(print).not.toHaveBeenCalled();
    expect(page.loading()).toBe(true);
    const request: TestRequest = http.expectOne(host + '/api/envios/1000001/documentos');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    request.flush(documentsResponse());
    await harness.fixture.whenStable();
    const element: HTMLElement = harness.routeNativeElement!;
    const paper: HTMLElement = element.querySelector<HTMLElement>('.document-sheet')!;
    expect(paper.textContent).toContain('Remesa de envío');
    expect(paper.textContent).toContain('1000001');
    expect(paper.textContent).toContain('María Josefina Muñoz Peña');
    expect(paper.textContent).toContain('Andrea López');
    expect(paper.textContent).toContain('Bogotá D.C.');
    expect(paper.textContent).toContain('Medellín');
    expect(paper.textContent).toContain('Calle 10 # 20-30');
    expect(paper.textContent).toContain('Carrera 50 # 10-20');
    expect(paper.textContent).toContain('3101234567');
    expect(paper.textContent).toContain('4 kg');
    expect(paper.textContent).toContain('0,024 m³');
    expect(paper.textContent).toContain('80.000');
    expect(element.querySelector('app-main-layout')?.classList.contains('printable-layout')).toBe(
      true,
    );
    element.querySelector<HTMLButtonElement>('.document-actions button')!.click();
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('invoices the sender and preserves precise server amounts in the printable receipt', async (): Promise<void> => {
    const page: ShipmentCompletionComponent = await open('/envios/1000001/factura');
    const response: ReturnType<typeof documentsResponse> = documentsResponse();
    http.expectOne(host + '/api/envios/1000001/documentos').flush({
      ...response,
      factura: {
        ...response.factura,
        cobro: {
          ...response.factura!.cobro,
          porcentajeRecargo: 0.012345,
          porcentajeIva: 0.1955,
          cargoValorDeclarado: 555.53,
          subtotal: 45555.53,
          iva: 8906.11,
          total: 54461.64,
        },
      },
    });
    await harness.fixture.whenStable();
    const paper: HTMLElement =
      harness.routeNativeElement!.querySelector<HTMLElement>('.document-sheet')!;
    expect(paper.textContent).toContain('Factura de venta');
    expect(paper.textContent).toContain('Facturado a · Remitente');
    expect(paper.textContent).toContain('María Josefina Muñoz Peña');
    expect(paper.textContent).not.toContain('Andrea');
    expect(paper.textContent).toContain('1012345678');
    expect(paper.textContent).toContain('1,2345%');
    expect(paper.textContent).toContain('19,55%');
    expect(paper.textContent).toContain('54.461,64');
    expect(page.canPrint()).toBe(true);
    http.expectNone(host + '/api/cotizaciones/parametros');
  });

  it('allows a historical waybill while blocking an invoice without a recorded billing', async (): Promise<void> => {
    const page: ShipmentCompletionComponent = await open('/envios/1000001/factura');
    http
      .expectOne(host + '/api/envios/1000001/documentos')
      .flush({ ...documentsResponse(), factura: null });
    await harness.fixture.whenStable();
    expect(page.canPrint()).toBe(false);
    expect(harness.routeNativeElement!.querySelector('[role="alert"]')?.textContent).toContain(
      'liquidación histórica',
    );
    expect(harness.routeNativeElement!.querySelector('.document-sheet')).toBeNull();
    expect(page.steps()[2].complete).toBe(false);
    page.selectStep('waybill');
    const waybill: ShipmentCompletionComponent = page;
    await harness.fixture.whenStable();
    expect(waybill.canPrint()).toBe(true);
    expect(harness.routeNativeElement!.querySelector('.document-sheet')).not.toBeNull();
  });

  it('travels between all completed shipment steps without editing or fetching another sale', async (): Promise<void> => {
    const page: ShipmentCompletionComponent = await open();
    page.selectStep('invoice');
    page.selectStep('unknown');
    expect(page.activeStep()).toBe('waybill');
    http.expectOne(host + '/api/envios/1000001/documentos').flush(documentsResponse());
    await harness.fixture.whenStable();
    const element: HTMLElement = harness.routeNativeElement!;
    const buttons: HTMLButtonElement[] = Array.from(
      element.querySelectorAll('app-workflow-steps button'),
    );
    expect(buttons.map((button: HTMLButtonElement): boolean => button.disabled)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(buttons[0].getAttribute('aria-label')).toContain('completado');
    buttons[2].click();
    await harness.fixture.whenStable();
    expect(element.querySelector('.document-sheet')?.textContent).toContain('Factura de venta');
    expect(element.querySelector('.document-actions .register-another')?.textContent).toContain(
      'Crear nuevo envío',
    );
    expect(buttons[2].getAttribute('aria-current')).toBe('step');
    expect(buttons[2].getAttribute('aria-label')).toContain('completado');
    buttons[0].click();
    await harness.fixture.whenStable();
    expect(element.textContent).toContain('solo pueden consultarse');
    expect(element.querySelector('.document-sheet')?.textContent).toContain(
      'María Josefina Muñoz Peña',
    );
    expect(element.querySelectorAll('input, select, textarea')).toHaveLength(0);
    expect(page.canPrint()).toBe(false);
    element.querySelector<HTMLButtonElement>('.workflow-footer button')!.click();
    await harness.fixture.whenStable();
    expect(page.activeStep()).toBe('waybill');
    element.querySelectorAll<HTMLButtonElement>('.workflow-footer button')[1].click();
    await harness.fixture.whenStable();
    expect(page.activeStep()).toBe('invoice');
    element.querySelector<HTMLButtonElement>('.workflow-footer button')!.click();
    await harness.fixture.whenStable();
    expect(page.activeStep()).toBe('waybill');
    element.querySelectorAll<HTMLButtonElement>('.workflow-footer button')[1].click();
    await harness.fixture.whenStable();
    element.querySelectorAll<HTMLButtonElement>('.workflow-footer button')[1].click();
    await harness.fixture.whenStable();
    expect(page.activeStep()).toBe('finish');
    expect(element.querySelector('.finish-panel')?.textContent).toContain('1000001');
    expect(page.canPrint()).toBe(false);
    element.querySelector<HTMLButtonElement>('.workflow-footer button')!.click();
    await harness.fixture.whenStable();
    expect(page.activeStep()).toBe('invoice');
    buttons[1].click();
    await harness.fixture.whenStable();
    expect(element.querySelector('.document-sheet')?.textContent).toContain('Remesa de envío');
    expect(page.canPrint()).toBe(true);
    http.expectNone(host + '/api/envios/1000001/documentos');
    http.expectNone(host + '/api/envios');
    http.expectNone(host + '/api/cotizaciones/parametros');
  });

  it.each(['waybill', 'invoice', 'finish'] as const)(
    'starts a blank registration from %s while keeping stored documents intact',
    async (step: 'waybill' | 'invoice' | 'finish'): Promise<void> => {
      const page: ShipmentCompletionComponent = await open();
      http.expectOne(host + '/api/envios/1000001/documentos').flush(documentsResponse());
      await harness.fixture.whenStable();
      page.selectStep(step);
      await harness.fixture.whenStable();
      const selector: string =
        step === 'finish' ? '.finish-panel button' : '.document-actions .register-another';
      harness.routeNativeElement!.querySelector<HTMLButtonElement>(selector)!.click();
      await harness.fixture.whenStable();
      expect(TestBed.inject(Router).url).toBe('/envios/nuevo');
      http.expectOne(host + '/api/ciudades').flush(cityResponses);
      http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
      await harness.fixture.whenStable();
      expect(
        harness.routeNativeElement!.querySelector<HTMLInputElement>('#sender-firstName')?.value,
      ).toBe('');
      const steps: NodeListOf<HTMLButtonElement> = harness.routeNativeElement!.querySelectorAll(
        'app-workflow-steps button',
      );
      expect(
        Array.from(steps).map((button: HTMLButtonElement): boolean => button.disabled),
      ).toEqual([false, true, true, true]);
      expect(TestBed.inject(SessionStore).isAuthenticated()).toBe(true);
      http.expectNone(host + '/api/envios');
    },
  );

  it('handles missing records and retries without printing stale data', async (): Promise<void> => {
    const page: ShipmentCompletionComponent = await open();
    http
      .expectOne(host + '/api/envios/1000001/documentos')
      .flush({}, { status: 404, statusText: 'Not Found' });
    await harness.fixture.whenStable();
    expect(page.canPrint()).toBe(false);
    expect(harness.routeNativeElement!.textContent).toContain('No se encontró');
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    await harness.fixture.whenStable();
    http.expectOne(host + '/api/envios/1000001/documentos').flush(documentsResponse());
    await harness.fixture.whenStable();
    expect(page.error()).toBeNull();
    expect(page.canPrint()).toBe(true);
  });

  it('rejects invalid guide routes without requesting documents', async (): Promise<void> => {
    const page: ShipmentCompletionComponent = await open('/envios/abc/factura');
    expect(page.canPrint()).toBe(false);
    expect(page.error()).toContain('no es válido');
    expect(harness.routeNativeElement!.querySelector('[role="alert"] button')).toBeNull();
    http.expectNone((request: import('@angular/common/http').HttpRequest<unknown>): boolean =>
      request.url.includes('/documentos'),
    );
  });

  it('cancels old requests when the guide changes or the page is left', async (): Promise<void> => {
    await open();
    const first: TestRequest = http.expectOne(host + '/api/envios/1000001/documentos');
    const page: ShipmentCompletionComponent = await open('/envios/1000002/remesa');
    expect(first.cancelled).toBe(true);
    const second: TestRequest = http.expectOne(host + '/api/envios/1000002/documentos');
    second.flush(documentsResponse(1000002));
    await harness.fixture.whenStable();
    expect(page.documents()?.waybill.guideNumber).toBe(1000002);
    await open('/envios/1000003/remesa');
    const third: TestRequest = http.expectOne(host + '/api/envios/1000003/documentos');
    await harness.navigateByUrl('/login');
    expect(third.cancelled).toBe(true);
  });

  it.each(['remesa', 'factura'])(
    'protects %s without a session and keeps the return path',
    async (kind: string): Promise<void> => {
      TestBed.inject(SessionStore).clear();
      const path: string = '/envios/1000001/' + kind;
      await harness.navigateByUrl(path);
      const router: Router = TestBed.inject(Router);
      expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe(path);
      expect(harness.routeNativeElement?.textContent).toContain('Iniciar sesión');
      http.expectNone(host + '/api/envios/1000001/documentos');
    },
  );

  it('clears an expired session and redirects on a document HTTP 401', async (): Promise<void> => {
    await open();
    http
      .expectOne(host + '/api/envios/1000001/documentos')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    await harness.fixture.whenStable();
    expect(TestBed.inject(SessionStore).isAuthenticated()).toBe(false);
    expect(TestBed.inject(Router).url).toContain('/login');
  });
});
