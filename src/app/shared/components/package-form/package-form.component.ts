import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, InputSignal, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { PackageControls } from '../../domain/package-form';
import { QuoteParameters } from '../../domain/quotation';
import { FieldComponent } from '../field/field.component';
import { InputComponent } from '../input/input.component';
import { InputFilterDirective } from '../input/input-filter.directive';

@Component({
  selector: 'app-package-form',
  imports: [
    ReactiveFormsModule,
    FieldComponent,
    InputComponent,
    InputFilterDirective,
    CurrencyPipe,
    DecimalPipe,
  ],
  templateUrl: './package-form.component.html',
  styleUrl: './package-form.component.scss',
})
export class PackageFormComponent {
  public readonly form: InputSignal<FormGroup<PackageControls>> =
    input.required<FormGroup<PackageControls>>();
  public readonly parameters: InputSignal<QuoteParameters | null> = input<QuoteParameters | null>(
    null,
  );
  public readonly volume: InputSignal<number | null> = input<number | null>(null);
  public readonly prefix: InputSignal<string> = input('');

  public id(field: string): string {
    return this.prefix() === '' ? field : this.prefix() + '-' + field;
  }

  public fieldError(field: keyof PackageControls): string | null {
    const control: PackageControls[keyof PackageControls] = this.form().controls[field];
    return control.touched && control.invalid
      ? field === 'declaredValue'
        ? 'Ingresa un valor entero mayor a cero.'
        : 'Ingresa un número mayor a cero, con hasta 3 decimales.'
      : null;
  }
}
