import '@angular/common/locales/global/es-CO';
import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QuoteSummaryComponent } from '../src/app/shared/components/quote-summary/quote-summary.component';
import { QuoteResult, calculateEstimate } from '../src/app/shared/domain/quotation';
import { quoteParameters } from './fixtures/api.fixtures';

interface SummaryMode {
  readonly name: string;
  readonly settled: boolean;
}

interface PercentageExample {
  readonly name: string;
  readonly surchargeRate: number;
  readonly vatRate: number;
  readonly surchargeLabel: string;
  readonly vatLabel: string;
  readonly surchargeText: string;
  readonly vatText: string;
  readonly totalText: string;
}

const modes: readonly SummaryMode[] = [
  { name: 'verified quotation', settled: false },
  { name: 'registered shipment receipt', settled: true },
];
const examples: readonly PercentageExample[] = [
  {
    name: 'usual rates without trailing zeros',
    surchargeRate: 0.015,
    vatRate: 0.19,
    surchargeLabel: '1,5%',
    vatLabel: '19%',
    surchargeText: '675,00',
    vatText: '8.678,25',
    totalText: '54.353,25',
  },
  {
    name: 'complete configured precision',
    surchargeRate: 0.012345,
    vatRate: 0.1955,
    surchargeLabel: '1,2345%',
    vatLabel: '19,55%',
    surchargeText: '555,53',
    vatText: '8.906,11',
    totalText: '54.461,64',
  },
  {
    name: 'minimum six-decimal coefficient',
    surchargeRate: 0.000001,
    vatRate: 0.000001,
    surchargeLabel: '0,0001%',
    vatLabel: '0,0001%',
    surchargeText: '0,05',
    vatText: '0,05',
    totalText: '45.000,10',
  },
  {
    name: 'upper rate limits',
    surchargeRate: 0.999999,
    vatRate: 1,
    surchargeLabel: '99,9999%',
    vatLabel: '100%',
    surchargeText: '44.999,96',
    vatText: '89.999,96',
    totalText: '179.999,92',
  },
  {
    name: 'zero rates',
    surchargeRate: 0,
    vatRate: 0,
    surchargeLabel: '0%',
    vatLabel: '0%',
    surchargeText: '0,00',
    vatText: '0,00',
    totalText: '45.000,00',
  },
];

describe.each(modes)('Percentage precision in $name', (mode: SummaryMode): void => {
  it.each(examples)(
    'renders $name with exact labels and amounts',
    async (example: PercentageExample): Promise<void> => {
      TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'es-CO' }] });
      const fixture: ComponentFixture<QuoteSummaryComponent> =
        TestBed.createComponent(QuoteSummaryComponent);
      const result: QuoteResult | null = calculateEstimate(
        { weight: 4, length: 0.4, width: 0.3, height: 0.2, declaredValue: 80000 },
        {
          ...quoteParameters,
          vatRate: example.vatRate,
          ranges: [{ from: 0, to: 1500000, rate: example.surchargeRate }],
        },
      );
      expect(result).not.toBeNull();
      fixture.componentRef.setInput('result', result);
      fixture.componentRef.setInput('settled', mode.settled);
      fixture.componentRef.setInput('confirmed', !mode.settled);
      fixture.componentRef.setInput(
        'billingDetails',
        mode.settled
          ? { baseWeight: 5, baseFare: 45000, additionalKilogramFare: 2000, additionalWeight: 0 }
          : null,
      );
      await fixture.whenStable();
      const element: HTMLElement = fixture.nativeElement as HTMLElement;
      const rows: HTMLDivElement[] = Array.from(
        element.querySelectorAll<HTMLDivElement>('dl > div'),
      );
      const surcharge: HTMLDivElement | undefined = rows.find(
        (row: HTMLDivElement): boolean =>
          row.querySelector('dt')?.textContent?.trim() ===
          'Valor declarado (' + example.surchargeLabel + ')',
      );
      const vat: HTMLDivElement | undefined = rows.find(
        (row: HTMLDivElement): boolean =>
          row.querySelector('dt')?.textContent?.trim() === 'IVA (' + example.vatLabel + ')',
      );
      expect(surcharge, 'The surcharge label must preserve the configured rate').toBeDefined();
      expect(vat, 'The VAT label must preserve the configured rate').toBeDefined();
      expect(surcharge?.querySelector('dd')?.textContent).toContain(example.surchargeText);
      expect(vat?.querySelector('dd')?.textContent).toContain(example.vatText);
      expect(element.querySelector('.total')?.textContent).toContain(example.totalText);
      expect(element.querySelector('.estimate-status')?.textContent).toContain(
        mode.settled ? 'Cobro registrado' : 'Cotización verificada',
      );
    },
  );
});
