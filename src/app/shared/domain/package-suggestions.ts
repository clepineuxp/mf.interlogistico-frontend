import { QuoteDraft } from './quotation';

export interface PackageSuggestion {
  readonly kind: 'weight' | 'dimensions';
  readonly values: Partial<QuoteDraft>;
}

export function suggestPackageValues(
  draft: QuoteDraft,
  factor: number | null,
): PackageSuggestion | null {
  if (factor === null || !Number.isFinite(factor) || factor <= 0) {
    return null;
  }
  if (
    draft.weight === '' &&
    validMeasurement(draft.length) &&
    validMeasurement(draft.width) &&
    validMeasurement(draft.height)
  ) {
    const weight: number = roundedMeasurement(
      (Number(draft.length.replace(',', '.')) *
        Number(draft.width.replace(',', '.')) *
        Number(draft.height.replace(',', '.')) *
        1_000_000) /
        factor,
    );
    return validMeasurement(String(weight))
      ? { kind: 'weight', values: { weight: String(weight) } }
      : null;
  }
  if (
    draft.length === '' &&
    draft.width === '' &&
    draft.height === '' &&
    validMeasurement(draft.weight)
  ) {
    const side: number = roundedMeasurement(
      Math.cbrt((Number(draft.weight.replace(',', '.')) * factor) / 1_000_000),
    );
    return validMeasurement(String(side))
      ? {
          kind: 'dimensions',
          values: { length: String(side), width: String(side), height: String(side) },
        }
      : null;
  }
  return null;
}

function validMeasurement(value: string): boolean {
  const measurement: number = Number(value.replace(',', '.'));
  return /^[0-9]+(?:[.,][0-9]{1,3})?$/.test(value) && measurement > 0 && measurement <= 1_000_000;
}

function roundedMeasurement(value: number): number {
  return Math.round(value * 1000) / 1000;
}
