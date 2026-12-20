import {
  Component,
  InputSignal,
  OutputEmitterRef,
  Signal,
  WritableSignal,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { DocumentPrinter } from '../../../shared/services/document-printer.service';
import { DocumentPreviewRequest, ShipmentDocuments } from '../domain/shipment-documents';
import {
  ShipmentDocumentsService,
  documentErrorMessage,
} from '../services/shipment-documents.service';
import { DocumentSheetComponent } from './document-sheet.component';

@Component({
  selector: 'app-document-preview',
  imports: [ModalComponent, ButtonComponent, DocumentSheetComponent],
  template: `
    <app-modal [title]="heading()" (dismissed)="closed.emit()">
      <div class="preview-actions">
        <button appButton (click)="print()" [disabled]="!canPrint()">Imprimir</button>
      </div>
      @if (loading()) {
        <p role="status">Consultando documento del envío…</p>
      }
      @if (error(); as message) {
        <section class="ui-notice" role="alert">
          <p>{{ message }}</p>
          <button appButton variant="secondary" (click)="retry()">Reintentar</button>
        </section>
      }
      @if (documents(); as documents) {
        <app-document-sheet [documents]="documents" [kind]="request().kind" />
      }
    </app-modal>
  `,
  styles: `
    .preview-actions {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 1rem;
    }
    @media print {
      .preview-actions {
        display: none;
      }
    }
  `,
})
export class DocumentPreviewComponent {
  private readonly service: ShipmentDocumentsService = inject(ShipmentDocumentsService);
  private readonly printer: DocumentPrinter = inject(DocumentPrinter);
  private readonly revision: WritableSignal<number> = signal(0);
  public readonly request: InputSignal<DocumentPreviewRequest> =
    input.required<DocumentPreviewRequest>();
  public readonly closed: OutputEmitterRef<void> = output<void>();
  public readonly documents: WritableSignal<ShipmentDocuments | null> =
    signal<ShipmentDocuments | null>(null);
  public readonly loading: WritableSignal<boolean> = signal(false);
  public readonly error: WritableSignal<string | null> = signal<string | null>(null);
  public readonly heading: Signal<string> = computed(
    (): string =>
      (this.request().kind === 'invoice' ? 'Factura' : 'Guía / Remesa') +
      ' · ' +
      this.request().guideNumber,
  );
  public readonly canPrint: Signal<boolean> = computed(
    (): boolean =>
      !this.loading() &&
      this.error() === null &&
      this.documents() !== null &&
      (this.request().kind === 'waybill' || this.documents()!.invoice !== null),
  );

  public constructor() {
    effect((cleanup: (callback: () => void) => void): void => {
      const request: DocumentPreviewRequest = this.request();
      this.revision();
      this.documents.set(null);
      this.error.set(null);
      this.loading.set(true);
      const subscription: Subscription = this.service.getDocuments(request.guideNumber).subscribe({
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
