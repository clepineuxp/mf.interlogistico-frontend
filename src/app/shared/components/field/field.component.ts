import { Component, InputSignal, input } from '@angular/core';
import { LabelComponent } from '../label/label.component';

@Component({
  selector: 'app-field',
  imports: [LabelComponent],
  template: `
    <label appLabel [attr.for]="controlId()">{{ label() }}</label>
    <div class="ui-field-control"><ng-content /></div>
    @if (error(); as message) {
      <p class="ui-field-error" [id]="controlId() + '-error'">{{ message }}</p>
    }
  `,
  host: { class: 'ui-field' },
})
export class FieldComponent {
  public readonly controlId: InputSignal<string> = input.required<string>();
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly error: InputSignal<string | null> = input<string | null>(null);
}
