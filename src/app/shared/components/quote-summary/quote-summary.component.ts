import { CurrencyPipe, DecimalPipe, PercentPipe } from '@angular/common';
import { Component, InputSignal, input } from '@angular/core';
import { BillingDetails, QuoteResult } from '../../domain/quotation';

@Component({
  selector: 'app-quote-summary',
  imports: [CurrencyPipe, DecimalPipe, PercentPipe],
  templateUrl: './quote-summary.component.html',
  styleUrl: './quote-summary.component.scss',
  host: { style: 'display: block' },
})
export class QuoteSummaryComponent {
  public readonly result: InputSignal<QuoteResult | null> = input<QuoteResult | null>(null);
  public readonly settled: InputSignal<boolean> = input(false);
  public readonly billingDetails: InputSignal<BillingDetails | null> = input<BillingDetails | null>(
    null,
  );
  public readonly confirmed: InputSignal<boolean> = input(false);
  public readonly loading: InputSignal<boolean> = input(false);
  public readonly headingId: InputSignal<string> = input('summary-title');
}
