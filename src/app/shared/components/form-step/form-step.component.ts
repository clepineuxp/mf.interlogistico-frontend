import { Component, InputSignal, OutputEmitterRef, input, output } from '@angular/core';

@Component({
  selector: 'app-form-step',
  templateUrl: './form-step.component.html',
  styleUrl: './form-step.component.scss',
})
export class FormStepComponent {
  public readonly stepId: InputSignal<string> = input.required<string>();
  public readonly title: InputSignal<string> = input.required<string>();
  public readonly locked: InputSignal<boolean> = input(false);
  public readonly expanded: InputSignal<boolean> = input(false);
  public readonly complete: InputSignal<boolean> = input(false);
  public readonly invalid: InputSignal<boolean> = input(false);
  public readonly summary: InputSignal<string> = input('');
  public readonly toggled: OutputEmitterRef<void> = output<void>();
}
