import { HttpErrorResponse } from '@angular/common/http';
import { documentsResponse } from '../../../../../Tests/fixtures/document.fixtures';
import {
  ShipmentDocuments,
  contactFullName,
  mapShipmentDocuments,
  parseGuideNumber,
} from '../domain/shipment-documents';
import { documentErrorMessage } from '../services/shipment-documents.service';

describe('Shipment document contracts', (): void => {
  it('maps recorded documents and all package/contact values without recalculating prices', (): void => {
    const documents: ShipmentDocuments = mapShipmentDocuments(documentsResponse());
    expect(documents.waybill.id).toBe('shipment-id');
    expect(documents.waybill.package).toEqual({
      weight: 4,
      length: 0.4,
      width: 0.3,
      height: 0.2,
      volume: 0.024,
      declaredValue: 80000,
    });
    expect(documents.waybill.sender.documentType).toBe('CC');
    expect(documents.waybill.sender.documentNumber).toBe('1012345678');
    expect(documents.waybill.sender.cityCode).toBe('11001');
    expect(contactFullName(documents.waybill.sender)).toBe('María Josefina Muñoz Peña');
    expect(contactFullName(documents.waybill.recipient)).toBe('Andrea López');
    expect(documents.invoice?.holder).toEqual(documents.waybill.sender);
    expect(documents.invoice?.billing).toEqual({
      baseWeight: 5,
      baseFare: 45000,
      additionalKilogramFare: 2000,
      additionalWeight: 0,
    });
    expect(documents.invoice?.quote.total).toBe(54085.5);
    expect(mapShipmentDocuments({ ...documentsResponse(), factura: null }).invoice).toBeNull();
  });

  it.each([
    null,
    '',
    '0',
    '1000000',
    '-1000001',
    '01',
    '1e6',
    '1.5',
    ' 1000001',
    '9007199254740992',
    'abc',
  ])('rejects invalid guide %s', (value: string | null): void =>
    expect(parseGuideNumber(value)).toBeNull(),
  );

  it('accepts real guide numbers and provides safe actionable document errors', (): void => {
    expect(parseGuideNumber('1000001')).toBe(1000001);
    expect(parseGuideNumber('9007199254740991')).toBe(Number.MAX_SAFE_INTEGER);
    expect(documentErrorMessage(new HttpErrorResponse({ status: 404 }))).toContain(
      'No se encontró',
    );
    expect(documentErrorMessage(new HttpErrorResponse({ status: 409 }))).toContain(
      'no están disponibles',
    );
    expect(documentErrorMessage(new HttpErrorResponse({ status: 0 }))).toContain('conectar');
    expect(documentErrorMessage(new Error('private'))).not.toContain('private');
    expect(
      documentErrorMessage(new HttpErrorResponse({ status: 500, error: { detail: 'private' } })),
    ).not.toContain('private');
  });
});
