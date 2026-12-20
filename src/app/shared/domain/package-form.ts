import { AbstractControl, FormControl, FormGroup, Validators } from '@angular/forms';
import { QuoteDraft } from './quotation';

export type PackageControls = { [Field in keyof QuoteDraft]: FormControl<string> };

export function createPackageForm(): FormGroup<PackageControls> {
  return new FormGroup<PackageControls>({
    weight: decimalControl(),
    length: decimalControl(),
    width: decimalControl(),
    height: decimalControl(),
    declaredValue: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/^[0-9]+$/),
        Validators.min(1),
        Validators.max(1_000_000_000_000),
      ],
    }),
  });
}

function decimalControl(): FormControl<string> {
  return new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.pattern(/^[0-9]+(?:[.,][0-9]{1,3})?$/),
      (control: AbstractControl<string>): { positive: boolean } | null => {
        const value: number = Number(control.value.replace(',', '.'));
        return value > 0 && value <= 1_000_000 ? null : { positive: true };
      },
    ],
  });
}
