import { installDialogTestSupport } from '../../../../../Tests/helpers/dialog-test-support';
import '@angular/common/locales/global/es-CO';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../../../app.config';
import { API_HOST } from '../../../configuration/api-host.token';
import { SessionStore } from '../../../shared/auth/session.store';
import { accessSession, parametersResponse } from '../../../../../Tests/fixtures/api.fixtures';
import { documentsResponse } from '../../../../../Tests/fixtures/document.fixtures';
import { cityResponses } from '../../../../../Tests/fixtures/shipment.fixtures';
import { salesResponse } from '../../../../../Tests/fixtures/sales.fixtures';
import { SalesPageComponent } from '../layouts/sales-page.component';

describe('Sales report', (): void => {
  let restoreDialog: () => void;
  beforeAll((): void => {
    restoreDialog = installDialogTestSupport();
  });
  afterAll((): void => restoreDialog());
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const host: string = 'https://localhost:7092';
  const endpoint: string = host + '/api/reportes/ventas?pagina=1&tamanoPagina=20';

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

  async function open(): Promise<SalesPageComponent> {
    const page: SalesPageComponent = await harness.navigateByUrl('/ventas', SalesPageComponent);
    await harness.fixture.whenStable();
    return page;
  }

  it('protects the report without a session and preserves the login return route', async (): Promise<void> => {
    TestBed.inject(SessionStore).clear();
    await harness.navigateByUrl('/ventas');
    const router: Router = TestBed.inject(Router);
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/ventas');
    expect(harness.routeNativeElement!.textContent).toContain('Iniciar sesión');
    http.expectNone(endpoint);
  });

  it('renders the shared table, exact values and document actions only after loading with Bearer', async (): Promise<void> => {
    const page: SalesPageComponent = await open();
    expect(page.loading()).toBe(true);
    expect(page.rows()).toEqual([]);
    expect(page.pageCount()).toBe(1);
    expect(harness.routeNativeElement!.querySelector('table')).toBeNull();
    const request: TestRequest = http.expectOne(endpoint);
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-access-token');
    request.flush(salesResponse());
    await harness.fixture.whenStable();
    const element: HTMLElement = harness.routeNativeElement!;
    expect(element.querySelector('app-table')).not.toBeNull();
    expect(
      Array.from(element.querySelectorAll('th')).map((header: HTMLTableCellElement): string =>
        header.textContent!.trim(),
      ),
    ).toEqual([
      'Número de guía (Remesa)',
      'Origen (Ciudad / Dirección)',
      'Destino (Ciudad / Dirección)',
      'Peso',
      'Valor declarado',
      'Acciones',
    ]);
    const rows: NodeListOf<HTMLTableRowElement> = element.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('1000002');
    expect(rows[0].textContent).toContain('Bogotá D.C. · Calle 10 # 20-30');
    expect(rows[0].textContent).toContain('Medellín · Carrera 50 # 10-20');
    expect(rows[0].textContent).toContain('4,125 kg');
    expect(rows[0].textContent).toContain('80.000');
    expect(
      rows[0].querySelector<HTMLButtonElement>('[aria-label="Imprimir factura 1000002"]')!.disabled,
    ).toBe(false);
    const historicalInvoice: HTMLButtonElement = rows[1].querySelector(
      '[aria-label="Imprimir factura 1000001"]',
    )!;
    expect(historicalInvoice.disabled).toBe(true);
    expect(historicalInvoice.title).toContain('liquidación histórica');
    historicalInvoice.click();
    http.expectNone(host + '/api/envios/1000001/documentos');
    expect(
      rows[1].querySelector<HTMLButtonElement>('[aria-label="Imprimir guía 1000001"]')!.disabled,
    ).toBe(false);
    expect(page.report()?.sales[0].invoiceAvailable).toBe(true);
    expect(element.querySelector('[aria-label="Navegación principal"]')?.textContent).toContain(
      'Reporte de ventas',
    );
  });

  it('paginates all records and blocks invalid or out of range requests', async (): Promise<void> => {
    const page: SalesPageComponent = await open();
    page.goToPage(2);
    http.expectOne(endpoint).flush(salesResponse(1, 41));
    await harness.fixture.whenStable();
    expect(page.pageCount()).toBe(3);
    [0, -1, 1.5, 4, Number.POSITIVE_INFINITY].forEach((invalid: number): void =>
      page.goToPage(invalid),
    );
    page.goToPage(1);
    await harness.fixture.whenStable();
    http.expectNone(endpoint);
    harness
      .routeNativeElement!.querySelectorAll<HTMLButtonElement>('.report-pagination button')[1]
      .click();
    await harness.fixture.whenStable();
    http
      .expectOne(host + '/api/reportes/ventas?pagina=2&tamanoPagina=20')
      .flush(salesResponse(2, 41));
    await harness.fixture.whenStable();
    expect(page.rows()[0].guideNumber).toBe(1000021);
    page.goToPage(3);
    await harness.fixture.whenStable();
    http
      .expectOne(host + '/api/reportes/ventas?pagina=3&tamanoPagina=20')
      .flush(salesResponse(3, 41));
    await harness.fixture.whenStable();
    expect(page.rows()).toHaveLength(1);
    expect(page.rows()[0].guideNumber).toBe(1000001);
    expect(
      harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>(
        '.report-pagination button',
      )[1].disabled,
    ).toBe(true);
    harness
      .routeNativeElement!.querySelector<HTMLButtonElement>('.report-pagination button')!
      .click();
    await harness.fixture.whenStable();
    http
      .expectOne(host + '/api/reportes/ventas?pagina=2&tamanoPagina=20')
      .flush(salesResponse(2, 41));
    await harness.fixture.whenStable();
    expect(page.report()?.page).toBe(2);
  });

  it('shows an empty state without inventing sales', async (): Promise<void> => {
    const page: SalesPageComponent = await open();
    http.expectOne(endpoint).flush(salesResponse(1, 0));
    await harness.fixture.whenStable();
    expect(page.rows()).toEqual([]);
    expect(page.pageCount()).toBe(1);
    expect(harness.routeNativeElement!.textContent).toContain('0 envíos registrados');
    expect(harness.routeNativeElement!.querySelector('tbody')?.textContent).toContain(
      'No hay ventas',
    );
    expect(
      harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>(
        '.report-pagination button',
      )[0].disabled,
    ).toBe(true);
  });

  it('cancels obsolete queries and hides old rows while explicitly refreshing', async (): Promise<void> => {
    const page: SalesPageComponent = await open();
    const first: TestRequest = http.expectOne(endpoint);
    page.refresh();
    await harness.fixture.whenStable();
    expect(first.cancelled).toBe(true);
    http.expectOne(endpoint).flush(salesResponse());
    await harness.fixture.whenStable();
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('.report-actions button')!.click();
    await harness.fixture.whenStable();
    expect(page.report()).toBeNull();
    expect(harness.routeNativeElement!.querySelector('table')).toBeNull();
    http.expectOne(endpoint).flush(salesResponse(1, 3));
    await harness.fixture.whenStable();
    expect(page.rows()[0].guideNumber).toBe(1000003);
    http.expectNone(host + '/api/envios');
  });

  it.each([0, 503])(
    'handles connection errors and supports an explicit retry: %s',
    async (status: number): Promise<void> => {
      const page: SalesPageComponent = await open();
      http.expectOne(endpoint).flush({}, { status, statusText: 'Unavailable' });
      await harness.fixture.whenStable();
      expect(page.loading()).toBe(false);
      expect(page.error()).toContain(status === 0 ? 'conectar' : 'consultar las ventas');
      harness
        .routeNativeElement!.querySelector<HTMLButtonElement>('[role="alert"] button')!
        .click();
      await harness.fixture.whenStable();
      http.expectOne(endpoint).flush(salesResponse());
      await harness.fixture.whenStable();
      expect(page.error()).toBeNull();
      expect(page.rows()).toHaveLength(2);
    },
  );

  it('cancels the request when leaving the report', async (): Promise<void> => {
    await open();
    const request: TestRequest = http.expectOne(endpoint);
    await harness.navigateByUrl('/login');
    expect(request.cancelled).toBe(true);
  });

  it.each(['remesa', 'factura'])(
    'previews and prints the exact %s in an overlay without leaving or reloading the report',
    async (kind: string): Promise<void> => {
      const print: ReturnType<typeof vi.spyOn> = vi
        .spyOn(window, 'print')
        .mockImplementation((): void => {});
      const page: SalesPageComponent = await open();
      http.expectOne(endpoint).flush(salesResponse());
      await harness.fixture.whenStable();
      const element: HTMLElement = harness.routeNativeElement!;
      const label: string =
        kind === 'remesa' ? 'Imprimir guía 1000002' : 'Imprimir factura 1000002';
      const trigger: HTMLButtonElement = element.querySelector('[aria-label="' + label + '"]')!;
      trigger.focus();
      trigger.click();
      await harness.fixture.whenStable();
      expect(TestBed.inject(Router).url).toBe('/ventas');
      expect(element.querySelector<HTMLDialogElement>('dialog')!.open).toBe(true);
      expect(element.querySelector('.report-content')!.classList.contains('preview-open')).toBe(
        true,
      );
      element.querySelector<HTMLButtonElement>('.preview-actions button')!.click();
      expect(print).not.toHaveBeenCalled();
      http.expectOne(host + '/api/envios/1000002/documentos').flush(documentsResponse(1000002));
      await harness.fixture.whenStable();
      expect(element.querySelector('dialog .document-sheet')?.textContent).toContain(
        kind === 'remesa' ? 'Remesa de envío' : 'Factura de venta',
      );
      expect(element.querySelector('dialog .document-sheet')?.textContent).toContain('1000002');
      expect(element.querySelector('dialog app-workflow-steps')).toBeNull();
      expect(element.querySelector('dialog .register-another')).toBeNull();
      expect(page.report()?.total).toBe(2);
      element.querySelector<HTMLButtonElement>('.preview-actions button')!.click();
      expect(print).toHaveBeenCalledTimes(1);
      const markup: string = element.querySelector('.document-sheet')!.innerHTML;
      element.querySelector<HTMLButtonElement>('[aria-label="Cerrar vista previa"]')!.click();
      await harness.fixture.whenStable();
      expect(element.querySelector('dialog')).toBeNull();
      expect(element.querySelector('.report-content')!.classList.contains('preview-open')).toBe(
        false,
      );
      expect(document.activeElement).toBe(trigger);
      expect(TestBed.inject(Router).url).toBe('/ventas');
      expect(page.report()?.total).toBe(2);
      http.expectNone(endpoint);
      http.expectNone(host + '/api/envios');
      http.expectNone(host + '/api/cotizaciones/parametros');
      // Both entry points render the same shared document, including its full markup.
      await harness.navigateByUrl('/envios/1000002/' + kind);
      await harness.fixture.whenStable();
      http.expectOne(host + '/api/envios/1000002/documentos').flush(documentsResponse(1000002));
      await harness.fixture.whenStable();
      expect(harness.routeNativeElement!.querySelector('.document-sheet')!.innerHTML).toBe(markup);
    },
  );

  it('keeps the current report page and focus when the preview is dismissed with Escape', async (): Promise<void> => {
    const page: SalesPageComponent = await open();
    http.expectOne(endpoint).flush(salesResponse(1, 41));
    await harness.fixture.whenStable();
    page.goToPage(2);
    await harness.fixture.whenStable();
    http
      .expectOne(host + '/api/reportes/ventas?pagina=2&tamanoPagina=20')
      .flush(salesResponse(2, 41));
    await harness.fixture.whenStable();
    const element: HTMLElement = harness.routeNativeElement!;
    const trigger: HTMLButtonElement = element.querySelector(
      '[aria-label="Imprimir guía 1000021"]',
    )!;
    trigger.focus();
    trigger.click();
    await harness.fixture.whenStable();
    const request: TestRequest = http.expectOne(host + '/api/envios/1000021/documentos');
    element.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    await harness.fixture.whenStable();
    expect(request.cancelled).toBe(true);
    expect(page.documentPreview()).toBeNull();
    expect(page.report()?.page).toBe(2);
    expect(page.rows()[0].guideNumber).toBe(1000021);
    expect(document.activeElement).toBe(trigger);
    http.expectNone(host + '/api/reportes/ventas?pagina=2&tamanoPagina=20');
  });

  it('cancels stale document requests, clears old data and validates each selected row', async (): Promise<void> => {
    const page: SalesPageComponent = await open();
    page.openDocument(1000002, 'waybill');
    expect(page.documentPreview()).toBeNull();
    http.expectOne(endpoint).flush(salesResponse(1, 3));
    await harness.fixture.whenStable();
    page.openDocument(9999999, 'waybill');
    page.openDocument(1000001, 'invoice');
    expect(page.documentPreview()).toBeNull();
    page.openDocument(1000002, 'waybill');
    await harness.fixture.whenStable();
    const first: TestRequest = http.expectOne(host + '/api/envios/1000002/documentos');
    page.openDocument(1000003, 'invoice');
    await harness.fixture.whenStable();
    expect(first.cancelled).toBe(true);
    expect(harness.routeNativeElement!.querySelector('.document-sheet')).toBeNull();
    const second: TestRequest = http.expectOne(host + '/api/envios/1000003/documentos');
    await harness.navigateByUrl('/login');
    expect(second.cancelled).toBe(true);
    expect(document.querySelector('dialog[open]')).toBeNull();
  });

  it.each([404, 409, 503])(
    'preserves the report on document failure and retries only the document: %s',
    async (status: number): Promise<void> => {
      await open();
      http.expectOne(endpoint).flush(salesResponse());
      await harness.fixture.whenStable();
      const element: HTMLElement = harness.routeNativeElement!;
      element.querySelector<HTMLButtonElement>('[aria-label="Imprimir guía 1000002"]')!.click();
      await harness.fixture.whenStable();
      http
        .expectOne(host + '/api/envios/1000002/documentos')
        .flush({}, { status, statusText: 'Unavailable' });
      await harness.fixture.whenStable();
      expect(element.querySelector('dialog [role="alert"]')).not.toBeNull();
      expect(element.querySelector<HTMLButtonElement>('.preview-actions button')!.disabled).toBe(
        true,
      );
      element.querySelector<HTMLButtonElement>('dialog [role="alert"] button')!.click();
      await harness.fixture.whenStable();
      http.expectOne(host + '/api/envios/1000002/documentos').flush(documentsResponse(1000002));
      await harness.fixture.whenStable();
      expect(element.querySelector('.document-sheet')).not.toBeNull();
      expect(element.querySelector<HTMLButtonElement>('.preview-actions button')!.disabled).toBe(
        false,
      );
      http.expectNone(endpoint);
    },
  );

  it('does not invent an invoice if its stored cost became unavailable', async (): Promise<void> => {
    await open();
    http.expectOne(endpoint).flush(salesResponse());
    await harness.fixture.whenStable();
    const element: HTMLElement = harness.routeNativeElement!;
    element.querySelector<HTMLButtonElement>('[aria-label="Imprimir factura 1000002"]')!.click();
    await harness.fixture.whenStable();
    http
      .expectOne(host + '/api/envios/1000002/documentos')
      .flush({ ...documentsResponse(), factura: null });
    await harness.fixture.whenStable();
    expect(element.querySelector('dialog [role="alert"]')!.textContent).toContain(
      'liquidación histórica',
    );
    expect(element.querySelector<HTMLButtonElement>('.preview-actions button')!.disabled).toBe(
      true,
    );
  });

  it('clears the preview and redirects on a protected document 401', async (): Promise<void> => {
    await open();
    http.expectOne(endpoint).flush(salesResponse());
    await harness.fixture.whenStable();
    harness
      .routeNativeElement!.querySelector<HTMLButtonElement>('[aria-label="Imprimir guía 1000002"]')!
      .click();
    await harness.fixture.whenStable();
    http
      .expectOne(host + '/api/envios/1000002/documentos')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toContain('/login');
    expect(document.querySelector('dialog[open]')).toBeNull();
  });

  it('starts registration through the shared action', async (): Promise<void> => {
    await open();
    http.expectOne(endpoint).flush(salesResponse());
    await harness.fixture.whenStable();
    harness
      .routeNativeElement!.querySelectorAll<HTMLButtonElement>('.report-actions button')[1]
      .click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/envios/nuevo');
    http.expectOne(host + '/api/ciudades').flush(cityResponses);
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    await harness.fixture.whenStable();
  });

  it('redirects an unauthorized report to login and clears the expired session', async (): Promise<void> => {
    await open();
    http.expectOne(endpoint).flush({}, { status: 401, statusText: 'Unauthorized' });
    await harness.fixture.whenStable();
    expect(TestBed.inject(SessionStore).isAuthenticated()).toBe(false);
    const router: Router = TestBed.inject(Router);
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/ventas');
  });
});
