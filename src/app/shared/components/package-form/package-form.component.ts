import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, InputSignal, WritableSignal, effect, input, signal } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { PackageControls } from '../../domain/package-form';
import { QuoteParameters } from '../../domain/quotation';
import { PackageSuggestion, suggestPackageValues } from '../../domain/package-suggestions';
import { Subscription } from 'rxjs';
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

  public readonly approximation: WritableSignal<PackageSuggestion | null> =
    signal<PackageSuggestion | null>(null);

  public constructor() {
    effect((cleanup: (callback: () => void) => void): void => {
      const form: FormGroup<PackageControls> = this.form();
      this.approximation.set(null);
      const subscription: Subscription = form.valueChanges.subscribe((): void => {
        const suggestion: PackageSuggestion | null = this.approximation();
        if (
          suggestion !== null &&
          Object.entries(suggestion.values).some(
            ([field, value]: [string, string]): boolean =>
              form.controls[field as keyof PackageControls].value !== value,
          )
        ) {
          this.approximation.set(null);
        }
      });
      cleanup((): void => subscription.unsubscribe());
    });
  }

  public suggestMissingValues(): void {
    const form: FormGroup<PackageControls> = this.form();
    if (form.disabled) {
      return;
    }
    const suggestion: PackageSuggestion | null = suggestPackageValues(
      form.getRawValue(),
      this.parameters()?.volumetricFactor ?? null,
    );
    if (
      suggestion === null ||
      Object.keys(suggestion.values).some(
        (field: string): boolean => form.controls[field as keyof PackageControls].disabled,
      )
    ) {
      return;
    }
    form.patchValue(suggestion.values);
    this.approximation.set(suggestion);
  }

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
