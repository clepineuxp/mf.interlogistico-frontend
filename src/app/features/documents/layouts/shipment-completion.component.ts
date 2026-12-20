import {
  Component,
  ElementRef,
  Injector,
  InputSignal,
  OutputEmitterRef,
  Signal,
  WritableSignal,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { WorkflowStepsComponent } from '../../../shared/components/workflow-steps/workflow-steps.component';
import {
  SHIPMENT_WORKFLOW_LABELS,
  ShipmentWorkflowStep,
  WorkflowStep,
  isShipmentWorkflowStep,
  shipmentWorkflowSteps,
} from '../../../shared/domain/shipment-workflow';
import { DocumentPrinter } from '../../../shared/services/document-printer.service';
import { ShipmentDocuments, parseGuideNumber } from '../domain/shipment-documents';
import {
  ShipmentDocumentsService,
  documentErrorMessage,
} from '../services/shipment-documents.service';
import { DocumentSheetComponent } from './document-sheet.component';

@Component({
  selector: 'app-shipment-completion',
  imports: [ButtonComponent, WorkflowStepsComponent, DocumentSheetComponent],
  templateUrl: './shipment-completion.component.html',
  styleUrl: './shipment-completion.component.scss',
})
export class ShipmentCompletionComponent {
  private readonly service: ShipmentDocumentsService = inject(ShipmentDocumentsService);
  private readonly printer: DocumentPrinter = inject(DocumentPrinter);
  private readonly injector: Injector = inject(Injector);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef<HTMLElement>);
  private readonly revision: WritableSignal<number> = signal(0);
  private readonly visited: WritableSignal<readonly ShipmentWorkflowStep[]> = signal<
    readonly ShipmentWorkflowStep[]
  >([]);
  public readonly guideNumber: InputSignal<number | null> = input.required<number | null>();
  public readonly initialStep: InputSignal<ShipmentWorkflowStep> =
    input<ShipmentWorkflowStep>('waybill');
  public readonly newShipment: OutputEmitterRef<void> = output<void>();
  public readonly activeStep: WritableSignal<ShipmentWorkflowStep> =
    signal<ShipmentWorkflowStep>('waybill');
  public readonly documents: WritableSignal<ShipmentDocuments | null> =
    signal<ShipmentDocuments | null>(null);
  public readonly loading: WritableSignal<boolean> = signal(false);
  public readonly error: WritableSignal<string | null> = signal<string | null>(null);
  public readonly steps: Signal<readonly WorkflowStep[]> = computed((): readonly WorkflowStep[] =>
    shipmentWorkflowSteps(this.documents() !== null, this.visited()),
  );
  public readonly heading: Signal<string> = computed(
    (): string => SHIPMENT_WORKFLOW_LABELS[this.activeStep()],
  );
  public readonly canPrint: Signal<boolean> = computed(
    (): boolean =>
      !this.loading() &&
      this.error() === null &&
      this.documents() !== null &&
      (this.activeStep() === 'waybill' ||
        (this.activeStep() === 'invoice' && this.documents()!.invoice !== null)),
  );

  public constructor() {
    effect((cleanup: (callback: () => void) => void): void => {
      this.revision();
      const guide: number | null = this.guideNumber();
      const number: number | null = parseGuideNumber(guide === null ? null : String(guide));
      this.activeStep.set(this.initialStep());
      this.visited.set([]);
      this.documents.set(null);
      this.error.set(null);
      if (number === null) {
        this.loading.set(false);
        this.error.set('El número de guía no es válido.');
        return;
      }
      this.loading.set(true);
      const subscription: Subscription = this.service.getDocuments(number).subscribe({
        next: (documents: ShipmentDocuments): void => {
          this.documents.set(documents);
          this.loading.set(false);
        },
        error: (error: unknown): void => {
          this.error.set(documentErrorMessage(error));
          this.loading.set(false);
        },
      });
      cleanup((): void => subscription.unsubscribe());
    });
    effect((): void => {
      const step: ShipmentWorkflowStep = this.activeStep();
      const documents: ShipmentDocuments | null = this.documents();
      if (
        documents !== null &&
        (step === 'waybill' || (step === 'invoice' && documents.invoice !== null))
      ) {
        this.visited.update(
          (visited: readonly ShipmentWorkflowStep[]): readonly ShipmentWorkflowStep[] =>
            visited.includes(step) ? visited : [...visited, step],
        );
      }
    });
  }

  public selectStep(step: string): void {
    if (
      !isShipmentWorkflowStep(step) ||
      !this.steps().some((item: WorkflowStep): boolean => item.id === step && !item.disabled)
    ) {
      return;
    }
    this.activeStep.set(step);
    afterNextRender(
      (): void => {
        this.element.nativeElement
          .querySelector<HTMLElement>('#workflow-title')
          ?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  public retry(): void {
    this.revision.update((revision: number): number => revision + 1);
  }
  public print(): void {
    if (this.canPrint()) {
      this.printer.print();
    }
  }
}
