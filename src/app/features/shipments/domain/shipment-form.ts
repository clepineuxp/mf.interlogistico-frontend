import {
  AbstractControl,
  FormControl,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { PackageControls, createPackageForm } from '../../../shared/domain/package-form';
import { ContactDraft } from './shipment';

export type ContactControls = { [Field in keyof ContactDraft]: FormControl<string> };
export interface ShipmentControls {
  sender: FormGroup<ContactControls>;
  recipient: FormGroup<ContactControls>;
  package: FormGroup<PackageControls>;
}

const namePattern: RegExp = /^\p{L}[\p{L}\p{M}]*(?: \p{L}[\p{L}\p{M}]*)*$/u;

export function createContactForm(): FormGroup<ContactControls> {
  return new FormGroup<ContactControls>(
    {
      documentType: textControl([
        Validators.required,
        Validators.pattern(/^(CC|CE|NIT|Pasaporte)$/),
      ]),
      documentNumber: textControl([Validators.required, Validators.maxLength(30)]),
      firstName: nameControl(true),
      middleName: nameControl(false),
      lastName: nameControl(true),
      secondLastName: nameControl(false),
      cityCode: textControl([Validators.required, Validators.pattern(/^[0-9]{5}$/)]),
      address: textControl([
        Validators.required,
        Validators.maxLength(200),
        Validators.pattern(/^[\p{L}\p{M}0-9 #.,/º°-]+$/u),
        (control: AbstractControl): ValidationErrors | null =>
          String(control.value).trim() === '' ? { required: true } : null,
      ]),
      phone: textControl([
        Validators.required,
        Validators.maxLength(20),
        Validators.pattern(/^[0-9]+$/),
      ]),
    },
    { validators: documentValidator },
  );
}

export function createShipmentForm(): FormGroup<ShipmentControls> {
  return new FormGroup<ShipmentControls>({
    sender: createContactForm(),
    recipient: createContactForm(),
    package: createPackageForm(),
  });
}

function textControl(validators: ValidatorFn[]): FormControl<string> {
  return new FormControl('', { nonNullable: true, validators });
}

function nameControl(required: boolean): FormControl<string> {
  return textControl([
    ...(required ? [Validators.required] : []),
    Validators.maxLength(60),
    Validators.pattern(namePattern),
  ]);
}

function documentValidator(control: AbstractControl): ValidationErrors | null {
  const document: string = String(control.get('documentNumber')?.value);
  const type: string = String(control.get('documentType')?.value);
  const pattern: RegExp = type === 'Pasaporte' ? /^[a-zA-Z0-9]+$/ : /^[0-9]+$/;
  return document === '' || pattern.test(document) ? null : { document: true };
}
