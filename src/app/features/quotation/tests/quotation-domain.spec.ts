import {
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
