import {
  DeclaredValueRange,
  sameQuoteParameters,
  QuoteInput,
  QuoteResult,
  calculateEstimate,
  packageVolume,
  parseDecimal,
  parseQuoteDraft,
} from '../domain/quotation';
import { quoteParameters } from '../../../../../Tests/fixtures/api.fixtures';

describe('Quick quotation calculations', (): void => {
  it.each([
    {
      input: { weight: 4, length: 0.4, width: 0.3, height: 0.2, declaredValue: 80000 },
      total: 54085.5,
    },
    {
      input: { weight: 8, length: 0.5, width: 0.5, height: 0.4, declaredValue: 600000 },
      total: 62207.25,
    },
    { input: { weight: 15, length: 1, width: 1, height: 1, declaredValue: 1200000 }, total: 80444 },
  ])(
    'matches the technical test example: $total',
    (example: { input: QuoteInput; total: number }): void => {
      expect(calculateEstimate(example.input, quoteParameters)?.total).toBe(example.total);
    },
  );

  it('normalizes decimal separators and uses the configured limits and rates', (): void => {
    expect(parseDecimal('0,4')).toBe(0.4);
    expect(
      parseQuoteDraft({
        weight: '4',
        length: '0,4',
        width: '0,3',
        height: '0,2',
        declaredValue: '80000',
      }).length,
    ).toBe(0.4);
    expect(packageVolume({ weight: 1, length: 1.2, width: 1, height: 1, declaredValue: 1 })).toBe(
      1.2,
    );
    const input: QuoteInput = {
      weight: 4,
      length: 1.2,
      width: 1,
      height: 1,
      declaredValue: 100001,
    };
    const result: QuoteResult | null = calculateEstimate(input, quoteParameters);
    expect(result?.surchargeRate).toBe(0.015);
    expect(calculateEstimate(input, { ...quoteParameters, baseFare: 50000 })?.grossAmount).toBe(
      50000,
    );
    expect(calculateEstimate(input, { ...quoteParameters, ranges: [] })).toBeNull();
  });

  it.each([
    { weight: 0, length: 1, width: 1, height: 1, declaredValue: 100 },
    { weight: Number.NaN, length: 1, width: 1, height: 1, declaredValue: 100 },
    { weight: 1, length: 1.1, width: 1.1, height: 1, declaredValue: 100 },
    { weight: 1, length: 1, width: 1, height: 1, declaredValue: 1500001 },
    { weight: 1, length: 1, width: 1, height: 1, declaredValue: 1.5 },
  ])('rejects invalid package $declaredValue', (input: QuoteInput): void => {
    expect(calculateEstimate(input, quoteParameters)).toBeNull();
  });
});

describe('Quotation parameter comparison', (): void => {
  it('detects changes in every price, limit and range and accepts equal values', (): void => {
    expect(sameQuoteParameters(null, quoteParameters)).toBe(false);
    expect(sameQuoteParameters(quoteParameters, { ...quoteParameters })).toBe(true);
    const fields: readonly (
      | 'baseFare'
      | 'baseWeight'
      | 'additionalKilogramFare'
      | 'maximumDeclaredValue'
      | 'maximumVolume'
      | 'vatRate'
    )[] = [
      'baseFare',
      'baseWeight',
      'additionalKilogramFare',
      'maximumDeclaredValue',
      'maximumVolume',
      'vatRate',
    ];
    for (const field of fields) {
      expect(
        sameQuoteParameters(quoteParameters, {
          ...quoteParameters,
          [field]: quoteParameters[field] + 1,
        }),
      ).toBe(false);
    }
    expect(sameQuoteParameters(quoteParameters, { ...quoteParameters, ranges: [] })).toBe(false);
    const rangeFields: readonly ('from' | 'to' | 'rate')[] = ['from', 'to', 'rate'];
    for (const field of rangeFields) {
      expect(
        sameQuoteParameters(quoteParameters, {
          ...quoteParameters,
          ranges: quoteParameters.ranges.map(
            (range: DeclaredValueRange, index: number): DeclaredValueRange =>
              index === 0 ? { ...range, [field]: range[field] + 1 } : range,
          ),
        }),
      ).toBe(false);
    }
  });
});

describe('Money rounding parity with backend decimals', (): void => {
  it.each([
    {
      weight: 5,
      extraFare: 2000,
      surcharge: 0.015,
      vat: 0.19,
      gross: 1001,
      charge: 15.02,
      tax: 193.04,
      total: 1209.06,
    },
    {
      weight: 5.005,
      extraFare: 2000,
      surcharge: 0.015,
      vat: 0.19,
      gross: 1011,
      charge: 15.17,
      tax: 194.97,
      total: 1221.14,
    },
    {
      weight: 5,
      extraFare: 2000,
      surcharge: 0,
      vat: 0.015,
      gross: 1001,
      charge: 0,
      tax: 15.02,
      total: 1016.02,
    },
    {
      weight: 5.5,
      extraFare: 2.01,
      surcharge: 0,
      vat: 0,
      gross: 1002.01,
      charge: 0,
      tax: 0,
      total: 1002.01,
    },
  ])(
    'rounds positive half cents consistently: $weight kg, $surcharge surcharge',
    (test: {
      weight: number;
      extraFare: number;
      surcharge: number;
      vat: number;
      gross: number;
      charge: number;
      tax: number;
      total: number;
    }): void => {
      const result: QuoteResult | null = calculateEstimate(
        { weight: test.weight, length: 0.4, width: 0.3, height: 0.2, declaredValue: 80000 },
        {
          ...quoteParameters,
          baseFare: 1001,
          additionalKilogramFare: test.extraFare,
          vatRate: test.vat,
          ranges: quoteParameters.ranges.map(
            (range: DeclaredValueRange, index: number): DeclaredValueRange =>
              index === 0 ? { ...range, rate: test.surcharge } : range,
          ),
        },
      );
      expect(result).toMatchObject({
        grossAmount: test.gross,
        declaredValueSurcharge: test.charge,
        vat: test.tax,
        total: test.total,
      });
    },
  );
});
