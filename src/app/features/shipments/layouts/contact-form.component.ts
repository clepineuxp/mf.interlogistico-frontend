import {
  Component,
  ElementRef,
  InputSignal,
  OutputEmitterRef,
  Signal,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FieldComponent } from '../../../shared/components/field/field.component';
import { InputComponent } from '../../../shared/components/input/input.component';
import {
  InputFilterDirective,
  InputFormat,
} from '../../../shared/components/input/input-filter.directive';
import { SelectComponent } from '../../../shared/components/select/select.component';
import {
  SearchableSelectComponent,
  SelectOption,
} from '../../../shared/components/searchable-select/searchable-select.component';
import { City, ContactDraft } from '../domain/shipment';
import { ContactControls } from '../domain/shipment-form';

interface ContactField {
  readonly key: Exclude<keyof ContactDraft, 'documentType' | 'cityCode'>;
  readonly label: string;
  readonly format: InputFormat;
  readonly maximumLength: number;
}

@Component({
  selector: 'app-shipment-contact',
  imports: [
    ReactiveFormsModule,
    FieldComponent,
    InputComponent,
    InputFilterDirective,
    SelectComponent,
    SearchableSelectComponent,
  ],
  templateUrl: './contact-form.component.html',
})
export class ContactFormComponent {
  public readonly prefix: InputSignal<string> = input.required<string>();
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef<HTMLElement>);
  public readonly form: InputSignal<FormGroup<ContactControls>> =
    input.required<FormGroup<ContactControls>>();
  public readonly cities: InputSignal<readonly City[]> = input.required<readonly City[]>();
  public readonly ready: OutputEmitterRef<void> = output<void>();
  public readonly cityOptions: Signal<readonly SelectOption[]> = computed(
    (): readonly SelectOption[] =>
      this.cities().map((city: City): SelectOption => ({
        value: city.code,
        label: city.name + ' · ' + city.department,
      })),
  );

  public citySelected(): void {
    if (this.form().valid) {
      this.ready.emit();
    }
  }

  public finish(event: FocusEvent): void {
    if (
      event.relatedTarget instanceof Node &&
      !this.element.nativeElement.contains(event.relatedTarget) &&
      this.form().valid
    ) {
      this.ready.emit();
    }
  }
  public readonly fields: readonly ContactField[] = [
    {
      key: 'documentNumber',
      label: 'Número de documento',
      format: 'alphanumeric',
      maximumLength: 30,
    },
    { key: 'firstName', label: 'Primer nombre', format: 'letters', maximumLength: 60 },
    { key: 'middleName', label: 'Segundo nombre (opcional)', format: 'letters', maximumLength: 60 },
    { key: 'lastName', label: 'Primer apellido', format: 'letters', maximumLength: 60 },
    {
      key: 'secondLastName',
      label: 'Segundo apellido (opcional)',
      format: 'letters',
      maximumLength: 60,
    },
    { key: 'address', label: 'Dirección', format: 'address', maximumLength: 200 },
    { key: 'phone', label: 'Teléfono', format: 'digits', maximumLength: 20 },
  ];

  public fieldError(field: keyof ContactDraft): string | null {
    const control: ContactControls[keyof ContactDraft] = this.form().controls[field];
    if (!control.touched) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Este campo es obligatorio.';
    }
    if (field === 'documentNumber' && this.form().hasError('document')) {
      return 'El documento no corresponde al tipo seleccionado.';
    }
    return control.invalid ? 'Revisa el formato y la longitud de este campo.' : null;
  }
}
