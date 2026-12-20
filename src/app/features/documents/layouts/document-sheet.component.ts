import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, InputSignal, Signal, computed, input } from '@angular/core';
import { QuoteSummaryComponent } from '../../../shared/components/quote-summary/quote-summary.component';
import { DocumentKind, ShipmentDocuments } from '../domain/shipment-documents';
import { DocumentContactComponent } from './document-contact.component';

@Component({
  selector: 'app-document-sheet',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, DocumentContactComponent, QuoteSummaryComponent],
  templateUrl: './document-sheet.component.html',
  styleUrl: './document-sheet.component.scss',
})
export class DocumentSheetComponent {
  public readonly documents: InputSignal<ShipmentDocuments> = input.required<ShipmentDocuments>();
  public readonly kind: InputSignal<DocumentKind | 'record'> = input<DocumentKind | 'record'>(
    'waybill',
  );
  public readonly heading: Signal<string> = computed((): string =>
    this.kind() === 'invoice'
      ? 'Factura de venta'
      : this.kind() === 'record'
        ? 'Datos del envío registrado'
        : 'Remesa de envío',
  );
}
