import { Component, InputSignal, OutputEmitterRef, input, output } from '@angular/core';
import { WorkflowStep } from '../../domain/shipment-workflow';

@Component({
  selector: 'app-workflow-steps',
  template: `
    <nav aria-label="Pasos del envío">
      <ol>
        @for (step of steps(); track step.id; let index = $index) {
          <li [class.current]="step.id === activeStep()" [class.complete]="step.complete">
            <button
              type="button"
              [disabled]="step.disabled"
              [attr.aria-current]="step.id === activeStep() ? 'step' : null"
              [attr.aria-label]="step.label + (step.complete ? ', completado' : '')"
              (click)="selected.emit(step.id)"
            >
              <span class="step-marker" aria-hidden="true">{{
                step.complete ? '✓' : index + 1
              }}</span>
              <span class="step-label">{{ step.label }}</span>
            </button>
          </li>
        }
      </ol>
    </nav>
  `,
  styleUrl: './workflow-steps.component.scss',
})
export class WorkflowStepsComponent {
  public readonly steps: InputSignal<readonly WorkflowStep[]> =
    input.required<readonly WorkflowStep[]>();
  public readonly activeStep: InputSignal<string> = input.required<string>();
  public readonly selected: OutputEmitterRef<string> = output<string>();
}
