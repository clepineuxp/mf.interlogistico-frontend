import { FormGroup } from '@angular/forms';
import { ShipmentControls, createShipmentForm } from '../domain/shipment-form';
import { ContactDraft, PackageDraft } from '../domain/shipment';
import { shipmentDraft } from '../../../../../Tests/fixtures/shipment.fixtures';

describe('Shipment input contracts', (): void => {
  let form: FormGroup<ShipmentControls>;
  beforeEach((): void => {
    form = createShipmentForm();
    form.setValue(shipmentDraft());
  });

  it('keeps four name fields, accented letters, optional names and document types', (): void => {
    expect(form.valid).toBe(true);
    form.controls.sender.patchValue({ firstName: 'Jose\u0301', lastName: 'Peña' });
    expect(form.valid).toBe(true);
    ['CC', 'CE', 'NIT', 'Pasaporte'].forEach((documentType: string): void => {
      form.controls.sender.patchValue({ documentType, documentNumber: '123456' });
      expect(form.valid).toBe(true);
    });
    form.controls.sender.patchValue({ documentType: 'Pasaporte', documentNumber: 'AB123' });
    expect(form.valid).toBe(true);
    form.controls.sender.controls.documentType.setValue('CC');
    expect(form.controls.sender.hasError('document')).toBe(true);
    form.controls.sender.controls.documentNumber.setValue('');
    expect(form.controls.sender.hasError('document')).toBe(false);
    expect(form.valid).toBe(false);
  });

  const invalidContacts: readonly { field: keyof ContactDraft; value: string }[] = [
    { field: 'documentType', value: 'TI' },
    { field: 'documentNumber', value: '123 456' },
    { field: 'documentNumber', value: '9'.repeat(31) },
    { field: 'firstName', value: '' },
    { field: 'firstName', value: 'Ana2' },
    { field: 'middleName', value: '   ' },
    { field: 'lastName', value: 'Pérez!' },
    { field: 'secondLastName', value: '3' },
    { field: 'firstName', value: 'A'.repeat(61) },
    { field: 'cityCode', value: '999' },
    { field: 'address', value: '   ' },
    { field: 'address', value: '<script>' },
    { field: 'address', value: 'A'.repeat(201) },
    { field: 'phone', value: '+57 300' },
    { field: 'phone', value: '3'.repeat(21) },
  ];
  it.each(invalidContacts)(
    'rejects invalid $field: $value',
    (test: { field: keyof ContactDraft; value: string }): void => {
      form.controls.sender.controls[test.field].setValue(test.value);
      expect(form.controls.sender.invalid).toBe(true);
    },
  );

  const invalidPackages: readonly { field: keyof PackageDraft; value: string }[] = [
    { field: 'weight', value: '0' },
    { field: 'length', value: '-1' },
    { field: 'width', value: '1e3' },
    { field: 'height', value: '1.2345' },
    { field: 'weight', value: '1000001' },
    { field: 'declaredValue', value: '0' },
    { field: 'declaredValue', value: '1.5' },
    { field: 'declaredValue', value: '1,000' },
    { field: 'declaredValue', value: '1000000000001' },
  ];
  it.each(invalidPackages)(
    'rejects invalid package $field: $value',
    (test: { field: keyof PackageDraft; value: string }): void => {
      form.controls.package.controls[test.field].setValue(test.value);
      expect(form.controls.package.invalid).toBe(true);
    },
  );
});
