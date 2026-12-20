import { provideHttpClient } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import { LOCALE_ID } from '@angular/core';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_HOST } from '../../../configuration/api-host.token';
import { SessionStore } from '../../../shared/auth/session.store';
import { By } from '@angular/platform-browser';
import { ShipmentCompletionComponent } from '../../documents/layouts/shipment-completion.component';
import { documentsResponse } from '../../../../../Tests/fixtures/document.fixtures';
import { ShipmentPageComponent } from '../layouts/shipment-page.component';
import { accessSession, parametersResponse } from '../../../../../Tests/fixtures/api.fixtures';
import {
  cityResponses,
  shipmentDraft,
  shipmentResponse,
} from '../../../../../Tests/fixtures/shipment.fixtures';

describe('Shipment registration', (): void => {
  let fixture: ComponentFixture<ShipmentPageComponent>;
  let page: ShipmentPageComponent;
  let element: HTMLElement;
  let http: HttpTestingController;
  let cities: TestRequest;
  let limits: TestRequest;
  const host: string = 'https://localhost:7092';

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_HOST, useValue: host },
      ],
    });
    TestBed.inject(SessionStore).set(accessSession());
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ShipmentPageComponent);
    page = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    cities = http.expectOne(host + '/api/ciudades');
    limits = http.expectOne(host + '/api/cotizaciones/parametros');
  });
  afterEach((): void => http.verify());

  it('recalculates registration before submitting with suggested equal dimensions', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    page.form.controls.package.patchValue({ length: '', width: '', height: '' });
    await fixture.whenStable();
    expect(page.estimate()).toBeNull();
    element.querySelector<HTMLInputElement>('#shipment-weight')!.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(page.form.controls.package.controls.length.value).toBe('0.288');
    expect(page.estimate()?.total).toBe(54085.5);
    page.submit();
    const request: TestRequest = http.expectOne(host + '/api/envios');
    expect(request.request.body.paquete.largo).toBe(0.288);
    expect(request.request.body.paquete.peso).toBe(4);
    request.flush(shipmentResponse());
    await loadRegisteredDocuments();
    expect(page.form.disabled).toBe(true);
    const before: string = JSON.stringify(page.form.getRawValue());
    element.querySelector<HTMLInputElement>('#shipment-weight')!.dispatchEvent(new Event('blur'));
    expect(JSON.stringify(page.form.getRawValue())).toBe(before);
    expect(page.registered()?.guideNumber).toBe(1000001);
  });

  it('continues in the same page using the confirmed guide and resets only on an explicit new shipment', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    const initialSteps: NodeListOf<HTMLButtonElement> = element.querySelectorAll(
      'app-workflow-steps button',
    );
    expect(
      Array.from(initialSteps).map((button: HTMLButtonElement): boolean => button.disabled),
    ).toEqual([false, true, true, true]);
    page.submit();
    http.expectOne(host + '/api/envios').flush(shipmentResponse(1000042));
    await loadRegisteredDocuments(1000042);
    const flow: ShipmentCompletionComponent = fixture.debugElement.query(
      By.directive(ShipmentCompletionComponent),
    ).componentInstance as ShipmentCompletionComponent;
    expect(flow.activeStep()).toBe('waybill');
    expect(element.querySelector<HTMLElement>('.registration-screen')?.hidden).toBe(true);
    expect(element.querySelector('.document-sheet')?.textContent).toContain('1000042');
    flow.selectStep('invoice');
    await fixture.whenStable();
    expect(element.querySelector('.document-sheet')?.textContent).toContain('Factura de venta');
    expect(page.form.disabled).toBe(true);
    flow.selectStep('registration');
    await fixture.whenStable();
    expect(element.querySelector('.document-sheet')?.textContent).toContain(
      'María Josefina Muñoz Peña',
    );
    expect(element.querySelectorAll('app-shipment-completion input')).toHaveLength(0);
    expect(page.form.disabled).toBe(true);
    flow.selectStep('finish');
    await fixture.whenStable();
    expect(page.registered()?.guideNumber).toBe(1000042);
    http.expectNone(host + '/api/envios');
    http.expectNone(host + '/api/envios/1000042/documentos');
    element.querySelector<HTMLButtonElement>('.finish-panel button')!.click();
    await fixture.whenStable();
    expect(page.registered()).toBeNull();
    expect(page.form.enabled).toBe(true);
    expect(page.form.controls.sender.controls.firstName.value).toBe('');
    expect(page.activeSection()).toBe('sender');
    expect(element.querySelector('app-shipment-completion')).toBeNull();
    expect(element.querySelector<HTMLElement>('.registration-screen')?.hidden).toBe(false);
  });

  it('keeps a successful registration locked when documents fail and retries only their query', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    page.submit();
    http.expectOne(host + '/api/envios').flush(shipmentResponse());
    await fixture.whenStable();
    http
      .expectOne(host + '/api/envios/1000001/documentos')
      .flush({}, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    expect(page.registered()?.guideNumber).toBe(1000001);
    expect(page.form.disabled).toBe(true);
    expect(element.querySelector('.confirmation strong')?.textContent).toBe('1000001');
    page.submit();
    http.expectNone(host + '/api/envios');
    element
      .querySelector<HTMLButtonElement>('app-shipment-completion [role="alert"] button')!
      .click();
    await loadRegisteredDocuments();
    expect(element.querySelector('.document-sheet')?.textContent).toContain('1000001');
    expect(page.form.disabled).toBe(true);
    http.expectNone(host + '/api/envios');
  });

  it('loads a catalog, exposes separate accessible fields and validates before sending', async (): Promise<void> => {
    expect(page.loading()).toBe(true);
    expect(page.volume()).toBeNull();
    expect(page.restriction()).toBeNull();
    page.loadCatalog();
    loadCatalog();
    await fixture.whenStable();
    expect(element.querySelectorAll('app-shipment-contact')).toHaveLength(2);
    expect(element.querySelector('#sender-cityCode')?.getAttribute('role')).toBe('combobox');
    expect(element.querySelector('#sender-firstName')).not.toBeNull();
    expect(element.querySelector('#recipient-secondLastName')).not.toBeNull();
    page.submit();
    await fixture.whenStable();
    http.expectNone(host + '/api/envios');
    expect(element.querySelector('#sender-firstName')?.getAttribute('aria-invalid')).toBe('true');
    expect(element.querySelector('#shipment-weight-error')?.textContent).toContain('mayor a cero');
  });

  it('sends the Spanish API contract, prevents duplicates and permits a fresh registration', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    expect(page.volume()).toBe(0.024);
    element
      .querySelector<HTMLFormElement>('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    page.submit();
    const request: TestRequest = http.expectOne(host + '/api/envios');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      remitente: {
        tipoDocumento: 'CC',
        numeroDocumento: '1012345678',
        primerNombre: 'María',
        segundoNombre: '',
        primerApellido: 'Muñoz',
        segundoApellido: '',
        codigoCiudad: '11001',
        direccion: 'Calle 10 # 20-30',
        telefono: '3001234567',
      },
      destinatario: {
        tipoDocumento: 'Pasaporte',
        numeroDocumento: 'AB12345',
        primerNombre: 'José',
        segundoNombre: 'Ángel',
        primerApellido: 'Peña',
        segundoApellido: 'Gómez',
        codigoCiudad: '05001',
        direccion: 'Carrera 50 # 10-20',
        telefono: '3101234567',
      },
      paquete: { peso: 4, largo: 0.4, ancho: 0.3, alto: 0.2, valorDeclarado: 80000 },
    });
    await fixture.whenStable();
    expect(element.querySelector<HTMLFieldSetElement>('fieldset')?.disabled).toBe(true);
    request.flush(shipmentResponse(), { status: 201, statusText: 'Created' });
    await loadRegisteredDocuments();
    expect(page.pending()).toBe(false);
    expect(element.textContent).toContain('se generó exitosamente');
    expect(element.querySelector('.confirmation strong')?.textContent).toBe('1000001');
    expect(page.registered()?.id).toBe('shipment-id');
    page.submit();
    http.expectNone(host + '/api/envios');
    element.querySelector<HTMLButtonElement>('.document-actions .register-another')!.click();
    await fixture.whenStable();
    expect(page.form.controls.sender.controls.firstName.value).toBe('');
    expect(page.registered()).toBeNull();
    expect(page.catalog()).not.toBeNull();
  });

  it('blocks excessive volume and declared values using server limits and validates city membership', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    page.form.controls.package.patchValue({ length: '1.21', width: '1', height: '1' });
    await fixture.whenStable();
    expect(page.restriction()).toContain('volumen');
    page.submit();
    http.expectNone(host + '/api/envios');
    page.form.controls.package.patchValue({ length: '1.2', declaredValue: '1500001' });
    await fixture.whenStable();
    expect(page.restriction()).toContain('declarado');
    page.form.controls.package.controls.declaredValue.setValue('1500000');
    await fixture.whenStable();
    expect(page.restriction()).toBeNull();
    page.form.controls.recipient.controls.cityCode.setValue('99999');
    await fixture.whenStable();
    expect(page.restriction()).toContain('ciudades');
    page.submit();
    http.expectNone(host + '/api/envios');
  });

  it('revalidates document changes and exposes pattern errors without sending invalid values', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    page.form.controls.recipient.controls.documentType.setValue('CC');
    page.form.controls.sender.controls.firstName.setValue('Ana2');
    page.submit();
    await fixture.whenStable();
    expect(element.querySelector('#recipient-documentNumber-error')?.textContent).toContain('tipo');
    expect(element.querySelector('#sender-firstName-error')?.textContent).toContain('formato');
    expect(element.querySelector('#recipient-documentNumber')?.getAttribute('inputmode')).toBe(
      'numeric',
    );
    http.expectNone(host + '/api/envios');
  });

  it('keeps registration unavailable until catalog loading succeeds and supports retry', async (): Promise<void> => {
    await fillForm();
    page.submit();
    http.expectNone(host + '/api/envios');
    cities.flush({}, { status: 503, statusText: 'Unavailable' });
    expect(limits.cancelled).toBe(true);
    await fixture.whenStable();
    expect(page.loading()).toBe(false);
    expect(element.textContent).toContain('No fue posible cargar');
    element.querySelector<HTMLButtonElement>('.ui-notice button')!.click();
    http.expectOne(host + '/api/ciudades').flush(cityResponses);
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    await fixture.whenStable();
    expect(page.catalogError()).toBeNull();
    expect(page.catalog()?.cities[0].name).toBe('Bogotá D.C.');
  });

  it.each([422, 500])(
    'shows a controlled server rejection and supports retry: %s',
    async (status: number): Promise<void> => {
      loadCatalog();
      await fillForm();
      page.submit();
      http
        .expectOne(host + '/api/envios')
        .flush(
          { detail: 'El volumen excede el límite actualizado.' },
          { status, statusText: 'Rejected' },
        );
      await fixture.whenStable();
      expect(element.querySelector('[role="alert"]')).not.toBeNull();
      expect(page.pending()).toBe(false);
      expect(page.registered()).toBeNull();
      if (status === 422) {
        expect(page.error()).toContain('actualizado');
      }
      page.submit();
      http.expectOne(host + '/api/envios').flush({
        ...shipmentResponse(),
        identificador: 'retry-id',
      });
      await loadRegisteredDocuments();
      expect(page.registered()?.id).toBe('retry-id');
    },
  );

  it('cancels catalog requests when leaving the page', (): void => {
    fixture.destroy();
    expect(cities.cancelled).toBe(true);
    expect(limits.cancelled).toBe(true);
  });

  it('starts with sender expanded, keeps the other steps collapsed and permits manual review', async (): Promise<void> => {
    loadCatalog();
    await fixture.whenStable();
    expect(element.textContent).not.toContain(
      'Datos del remitente, del destinatario y del paquete.',
    );
    expect(element.querySelector('#sender-toggle')?.getAttribute('aria-expanded')).toBe('true');
    expect(element.querySelector('#recipient-toggle')?.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelector('#package-toggle')?.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelector('#sender-toggle')?.textContent).toContain('Incompleto');
    page.contactReady('recipient');
    page.contactReady('sender');
    expect(page.activeSection()).toBe('sender');
    element.querySelector<HTMLButtonElement>('#package-toggle')!.click();
    await fixture.whenStable();
    expect(page.activeSection()).toBe('package');
    element.querySelector<HTMLButtonElement>('#package-toggle')!.click();
    await fixture.whenStable();
    expect(page.activeSection()).toBeNull();
    page.advance('package');
    await fixture.whenStable();
    expect(page.activeSection()).toBe('package');
    expect(page.attempted()).toBe(true);
  });

  it('collapses completed contacts, advances through the flow and preserves their data', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    page.form.controls.sender.controls.cityCode.setValue('');
    await fixture.whenStable();
    const senderCity: HTMLInputElement = element.querySelector('#sender-cityCode')!;
    senderCity.value = 'bogota';
    senderCity.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('#sender-body [role="option"] button')!.click();
    await fixture.whenStable();
    expect(page.activeSection()).toBe('recipient');
    expect(element.querySelector('#sender-toggle')?.textContent).toContain('Completo');
    expect(element.querySelector('#sender-toggle')?.textContent).toContain('María Muñoz');
    expect(element.querySelector<HTMLElement>('#sender-body')?.hidden).toBe(true);
    page.advance('recipient');
    await fixture.whenStable();
    expect(page.activeSection()).toBe('package');
    page.advance('package');
    await fixture.whenStable();
    expect(page.activeSection()).toBeNull();
    expect(element.querySelector('#package-toggle')?.textContent).toContain('Completo');
    expect(page.form.getRawValue().sender.cityCode).toBe('11001');
    page.toggle('sender');
    await fixture.whenStable();
    const firstName: HTMLInputElement = element.querySelector('#sender-firstName')!;
    firstName.dispatchEvent(
      new FocusEvent('focusout', {
        bubbles: true,
        relatedTarget: element.querySelector('.register-submit'),
      }),
    );
    await fixture.whenStable();
    expect(page.activeSection()).toBe('recipient');
  });

  it('opens and focuses each first incomplete section instead of sending a partial registration', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    page.form.controls.sender.controls.firstName.setValue('');
    page.form.controls.recipient.controls.phone.setValue('');
    page.form.controls.package.controls.weight.setValue('');
    await fixture.whenStable();
    page.toggle('package');
    element.querySelector<HTMLButtonElement>('.register-submit')!.click();
    await fixture.whenStable();
    expect(page.activeSection()).toBe('sender');
    expect(page.incompleteMessage()).toContain('remitente');
    expect((document.activeElement as HTMLElement).id).toBe('sender-firstName');
    page.form.controls.sender.controls.firstName.setValue('María');
    await fixture.whenStable();
    page.submit();
    await fixture.whenStable();
    expect(page.activeSection()).toBe('recipient');
    expect(page.incompleteMessage()).toContain('destinatario');
    expect((document.activeElement as HTMLElement).id).toBe('recipient-phone');
    page.form.controls.recipient.controls.phone.setValue('3101234567');
    await fixture.whenStable();
    page.submit();
    await fixture.whenStable();
    expect(page.activeSection()).toBe('package');
    expect(page.incompleteMessage()).toContain('paquete');
    expect((document.activeElement as HTMLElement).id).toBe('shipment-weight');
    http.expectNone(host + '/api/envios');
  });

  it('shares the quotation breakdown and updates the final estimate before registration', async (): Promise<void> => {
    loadCatalog();
    page.form.controls.package.setValue(shipmentDraft().package);
    await fixture.whenStable();
    expect(page.estimate()?.total).toBe(54085.5);
    expect(page.sectionSummary('package')).toContain('54.085,50');
    expect(page.isComplete('sender')).toBe(false);
    expect(page.isComplete('package')).toBe(true);
    const summary: HTMLElement = element.querySelector('app-quote-summary')!;
    expect(summary.textContent).toContain('Tarifa por peso');
    expect(summary.textContent).toContain('Subtotal');
    expect(summary.textContent).toContain('IVA');
    page.form.controls.package.patchValue({ weight: '8', declaredValue: '600000' });
    await fixture.whenStable();
    expect(page.estimate()).toMatchObject({
      grossAmount: 51000,
      declaredValueSurcharge: 1275,
      vat: 9932.25,
      total: 62207.25,
    });
    const expected: string = new CurrencyPipe(TestBed.inject(LOCALE_ID)).transform(
      62207.25,
      'COP',
      'symbol-narrow',
      '1.2-2',
    )!;
    expect(summary.querySelector('.total')?.textContent?.trim()).toBe(expected);
    page.form.controls.package.controls.weight.setValue('0');
    await fixture.whenStable();
    expect(page.estimate()).toBeNull();
    expect(summary.querySelector('.total')).toBeNull();
    expect(page.sectionSummary('package')).toBe('');
    http.expectNone(host + '/api/envios');
  });

  it('uses all server tariffs rather than fixed prices in the shipment preview', async (): Promise<void> => {
    cities.flush(cityResponses);
    limits.flush({ ...parametersResponse, tarifaBase: 60000, tasaIva: 0.1 });
    await fillForm();
    expect(page.estimate()).toMatchObject({
      grossAmount: 60000,
      declaredValueSurcharge: 600,
      vat: 6060,
      total: 66660,
    });
    expect(page.sectionSummary('package')).toContain('0.024');
  });

  it('does not advance when a city is selected before the remaining contact fields are complete', async (): Promise<void> => {
    loadCatalog();
    await fixture.whenStable();
    const input: HTMLInputElement = element.querySelector('#sender-cityCode')!;
    input.value = 'bogota';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('#sender-body [role="option"] button')!.click();
    await fixture.whenStable();
    expect(page.activeSection()).toBe('sender');
    expect(page.isComplete('sender')).toBe(false);
    page.advance('sender');
    await fixture.whenStable();
    expect(page.attempted()).toBe(true);
  });

  it('cancels pending registration handling when leaving the page', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    page.submit();
    const request: TestRequest = http.expectOne(host + '/api/envios');
    fixture.destroy();
    expect(request.cancelled).toBe(true);
  });

  it('locks all steps, focuses the guide confirmation and preserves the server billing until reset', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    expect(page.displayedQuote()?.total).toBe(54085.5);
    page.submit();
    const request: TestRequest = http.expectOne(host + '/api/envios');
    page.toggle('package');
    page.advance('sender');
    page.contactReady('sender');
    page.reset();
    expect(page.form.getRawValue().sender.firstName).toBe('María');
    expect(page.activeSection()).toBe('sender');
    request.flush({
      ...shipmentResponse(1000042),
      tarifaBase: 60000,
      valorKilogramoAdicional: 3000,
      kilosAdicionales: 3,
      cobro: {
        volumen: 0.024,
        valorBruto: 69000,
        porcentajeRecargo: 0.01,
        cargoValorDeclarado: 690,
        subtotal: 69690,
        porcentajeIva: 0.1,
        iva: 6969,
        total: 76659,
      },
    });
    await loadRegisteredDocuments(1000042);
    expect(page.form.disabled).toBe(true);
    expect(page.activeSection()).toBeNull();
    expect(document.activeElement).toBe(element.querySelector('.confirmation'));
    expect(element.querySelector('.confirmation strong')?.textContent).toBe('1000042');
    expect(element.querySelector('.confirmation')?.textContent).not.toContain('shipment-id');
    expect(element.querySelector('app-quote-summary')?.textContent).toContain('RESUMEN DEL COBRO');
    expect(element.querySelector('app-quote-summary')?.textContent).toContain(
      'Tarifa base (hasta 5 kg)',
    );
    expect(element.querySelector('app-quote-summary')?.textContent).toContain('3 kg adicionales');
    expect(element.querySelector('app-quote-summary')?.textContent).not.toContain(
      'Estimación preliminar',
    );
    const expected: string = new CurrencyPipe(TestBed.inject(LOCALE_ID)).transform(
      76659,
      'COP',
      'symbol-narrow',
      '1.2-2',
    )!;
    expect(element.querySelector('.total')?.textContent?.trim()).toBe(expected);
    const sections: readonly ('sender' | 'recipient' | 'package')[] = [
      'sender',
      'recipient',
      'package',
    ];
    for (const section of sections) {
      const header: HTMLButtonElement = element.querySelector('#' + section + '-toggle')!;
      expect(header.disabled).toBe(true);
      expect(header.textContent).toContain('Completo');
      header.click();
      page.toggle(section);
      page.advance(section);
    }
    page.contactReady('sender');
    page.submit();
    expect(page.activeSection()).toBeNull();
    http.expectNone(host + '/api/envios');
    page.form.controls.sender.controls.firstName.setValue('Otro');
    page.form.controls.package.controls.weight.setValue('20');
    await fixture.whenStable();
    expect(page.registered()?.guideNumber).toBe(1000042);
    expect(page.sectionSummary('sender')).toContain('María Muñoz');
    expect(page.sectionSummary('package')).toContain('76.659,00');
    expect(page.displayedQuote()?.total).toBe(76659);
    expect(page.registered()?.billing.additionalKilogramFare).toBe(3000);
    const flow: ShipmentCompletionComponent = fixture.debugElement.query(
      By.directive(ShipmentCompletionComponent),
    ).componentInstance as ShipmentCompletionComponent;
    flow.selectStep('registration');
    await fixture.whenStable();
    expect(element.querySelector('.document-sheet')?.textContent).toContain(
      'María Josefina Muñoz Peña',
    );
    expect(element.querySelector('.document-sheet')?.textContent).not.toContain('Otro');
    expect(page.form.disabled).toBe(true);
    element.querySelector<HTMLButtonElement>('.document-actions .register-another')!.click();
    await fixture.whenStable();
    expect(page.form.enabled).toBe(true);
    expect(page.activeSection()).toBe('sender');
    expect(page.registered()).toBeNull();
    expect(element.querySelector('.confirmation')).toBeNull();
    expect(element.querySelector('app-quote-summary')?.textContent).toContain('TU COTIZACIÓN');
    expect(element.querySelector<HTMLButtonElement>('#sender-toggle')?.disabled).toBe(false);
    expect(page.displayedQuote()).toBeNull();
  });

  it('refreshes tariffs and admission limits without reloading cities or clearing contacts', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    window.dispatchEvent(new Event('focus'));
    http
      .expectOne(host + '/api/cotizaciones/parametros')
      .flush({ ...parametersResponse, tarifaBase: 60000, tasaIva: 0.1 });
    await fixture.whenStable();
    expect(page.estimate()?.total).toBe(66660);
    expect(page.form.getRawValue()).toEqual(shipmentDraft());
    http.expectNone(host + '/api/ciudades');
    window.dispatchEvent(new Event('focus'));
    http
      .expectOne(host + '/api/cotizaciones/parametros')
      .flush({ ...parametersResponse, volumenMaximo: 0.02 });
    await fixture.whenStable();
    expect(page.estimate()).toBeNull();
    expect(page.restriction()).toContain('volumen');
    page.submit();
    http.expectNone(host + '/api/envios');
    window.dispatchEvent(new Event('focus'));
    http
      .expectOne(host + '/api/cotizaciones/parametros')
      .flush({ ...parametersResponse, valorDeclaradoMaximo: 70000 });
    await fixture.whenStable();
    expect(page.restriction()).toContain('declarado');
    window.dispatchEvent(new Event('focus'));
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    await fixture.whenStable();
    expect(page.estimate()?.total).toBe(54085.5);
    expect(page.form.getRawValue().sender.firstName).toBe('María');
  });

  it('recovers from refresh failures and cancels polling around catalog retry and completed registration', async (): Promise<void> => {
    loadCatalog();
    await fillForm();
    window.dispatchEvent(new Event('focus'));
    http
      .expectOne(host + '/api/cotizaciones/parametros')
      .flush({}, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    expect(page.catalogError()).toContain('actualizar');
    expect(page.estimate()).toBeNull();
    page.submit();
    http.expectNone(host + '/api/envios');
    window.dispatchEvent(new Event('focus'));
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    await fixture.whenStable();
    expect(page.catalogError()).toBeNull();
    window.dispatchEvent(new Event('focus'));
    const beforeReload: TestRequest = http.expectOne(host + '/api/cotizaciones/parametros');
    page.loadCatalog();
    expect(beforeReload.cancelled).toBe(true);
    page.submit();
    http.expectNone(host + '/api/envios');
    http.expectOne(host + '/api/ciudades').flush(cityResponses);
    http.expectOne(host + '/api/cotizaciones/parametros').flush(parametersResponse);
    await fixture.whenStable();
    window.dispatchEvent(new Event('focus'));
    const beforeRegistration: TestRequest = http.expectOne(host + '/api/cotizaciones/parametros');
    page.submit();
    expect(beforeRegistration.cancelled).toBe(true);
    window.dispatchEvent(new Event('focus'));
    http.expectNone(host + '/api/cotizaciones/parametros');
    http.expectOne(host + '/api/envios').flush(shipmentResponse());
    await loadRegisteredDocuments();
    window.dispatchEvent(new Event('focus'));
    http.expectNone(host + '/api/cotizaciones/parametros');
    expect(page.displayedQuote()?.total).toBe(54085.5);
    expect(page.registered()?.guideNumber).toBe(1000001);
    expect(page.form.disabled).toBe(true);
  });

  async function loadRegisteredDocuments(guide: number = 1000001): Promise<void> {
    await fixture.whenStable();
    http.expectOne(host + '/api/envios/' + guide + '/documentos').flush(documentsResponse(guide));
    await fixture.whenStable();
  }

  function loadCatalog(): void {
    cities.flush(cityResponses);
    limits.flush(parametersResponse);
  }

  async function fillForm(): Promise<void> {
    page.form.setValue(shipmentDraft());
    await fixture.whenStable();
  }
});
