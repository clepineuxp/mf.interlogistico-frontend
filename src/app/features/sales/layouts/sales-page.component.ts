import { formatCurrency, formatNumber } from '@angular/common';
import {
  Component,
  LOCALE_ID,
  Signal,
  WritableSignal,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import {
  TableColumn,
  TableComponent,
  TableRow,
} from '../../../shared/components/table/table.component';
import { httpErrorMessage } from '../../../shared/http/http-error-message';
import { MainLayoutComponent } from '../../../shared/layouts/main-layout.component';
import { DocumentKind, DocumentPreviewRequest } from '../../documents/domain/shipment-documents';
import { DocumentPreviewComponent } from '../../documents/layouts/document-preview.component';
import { Sale, SalesReport } from '../domain/sales-report';
import { SalesReportService } from '../services/sales-report.service';

interface SaleRow extends TableRow {
  readonly guideNumber: number;
  readonly origin: string;
  readonly destination: string;
  readonly weight: string;
  readonly declaredValue: string;
  readonly invoiceAvailable: boolean;
}

@Component({
  selector: 'app-sales-page',
  imports: [
    MainLayoutComponent,
    ButtonComponent,
    TableComponent,
    RouterLink,
    DocumentPreviewComponent,
  ],
  templateUrl: './sales-page.component.html',
  styleUrl: './sales-page.component.scss',
})
export class SalesPageComponent {
  private readonly service: SalesReportService = inject(SalesReportService);
  private readonly locale: string = inject(LOCALE_ID);
  private readonly requestedPage: WritableSignal<number> = signal(1);
  private readonly revision: WritableSignal<number> = signal(0);
  public readonly documentPreview: WritableSignal<DocumentPreviewRequest | null> =
    signal<DocumentPreviewRequest | null>(null);
  public readonly pageSize: number = 20;
  public readonly report: WritableSignal<SalesReport | null> = signal<SalesReport | null>(null);
  public readonly loading: WritableSignal<boolean> = signal(false);
  public readonly error: WritableSignal<string | null> = signal<string | null>(null);
  public readonly pageCount: Signal<number> = computed((): number => {
    const report: SalesReport | null = this.report();
    return report === null ? 1 : Math.max(1, Math.ceil(report.total / report.pageSize));
  });
  public readonly columns: readonly TableColumn[] = [
    { key: 'guideNumber', label: 'Número de guía (Remesa)' },
    { key: 'origin', label: 'Origen (Ciudad / Dirección)' },
    { key: 'destination', label: 'Destino (Ciudad / Dirección)' },
    { key: 'weight', label: 'Peso' },
    { key: 'declaredValue', label: 'Valor declarado' },
    { key: 'actions', label: 'Acciones' },
  ];
  public readonly rows: Signal<readonly SaleRow[]> = computed((): readonly SaleRow[] =>
    (this.report()?.sales ?? []).map((sale: Sale): SaleRow => ({
      guideNumber: sale.guideNumber,
      origin: sale.originCity + ' · ' + sale.originAddress,
      destination: sale.destinationCity + ' · ' + sale.destinationAddress,
      weight: formatNumber(sale.weight, this.locale, '1.0-3') + ' kg',
      declaredValue: formatCurrency(sale.declaredValue, this.locale, '$', 'COP', '1.0-0'),
      invoiceAvailable: sale.invoiceAvailable,
    })),
  );

  public constructor() {
    effect((cleanup: (callback: () => void) => void): void => {
      const page: number = this.requestedPage();
      this.revision();
      this.report.set(null);
      this.error.set(null);
      this.loading.set(true);
      const subscription: Subscription = this.service.getReport(page, this.pageSize).subscribe({
        next: (report: SalesReport): void => {
          this.report.set(report);
          this.loading.set(false);
        },
        error: (error: unknown): void => {
          this.error.set(
            httpErrorMessage(error, 'No fue posible consultar las ventas. Intenta nuevamente.'),
          );
          this.loading.set(false);
        },
      });
      cleanup((): void => subscription.unsubscribe());
    });
  }

  public openDocument(guideNumber: number, kind: DocumentKind): void {
    const sale: Sale | undefined = this.report()?.sales.find(
      (sale: Sale): boolean => sale.guideNumber === guideNumber,
    );
    if (sale === undefined || (kind === 'invoice' && !sale.invoiceAvailable)) {
      return;
    }
    this.documentPreview.set({ guideNumber: sale.guideNumber, kind });
  }

  public refresh(): void {
    this.revision.update((revision: number): number => revision + 1);
  }

  public goToPage(page: number): void {
    if (this.loading() || !Number.isInteger(page) || page < 1 || page > this.pageCount()) {
      return;
    }
    this.requestedPage.set(page);
  }
}
