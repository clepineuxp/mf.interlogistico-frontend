import { packageVolume, parseDecimal } from './package';

export { packageVolume, parseDecimal } from './package';

export interface QuoteInput {
  readonly weight: number;
  readonly length: number;
  readonly width: number;
  readonly height: number;
  readonly declaredValue: number;
}

export interface QuoteDraft {
  readonly weight: string;
  readonly length: string;
  readonly width: string;
  readonly height: string;
  readonly declaredValue: string;
}

export interface DeclaredValueRange {
  readonly from: number;
  readonly to: number;
  readonly rate: number;
}

export interface QuoteParameters {
  readonly baseFare: number;
  readonly baseWeight: number;
  readonly additionalKilogramFare: number;
  readonly maximumDeclaredValue: number;
  readonly maximumVolume: number;
  readonly vatRate: number;
  readonly volumetricFactor: number | null;
  readonly ranges: readonly DeclaredValueRange[];
}

export interface QuoteResult {
  readonly volume: number;
  readonly grossAmount: number;
  readonly surchargeRate: number;
  readonly declaredValueSurcharge: number;
  readonly subtotal: number;
  readonly vatRate: number;
  readonly vat: number;
  readonly total: number;
}

export interface QuoteParametersResponse {
  readonly tarifaBase: number;
  readonly pesoBase: number;
  readonly valorKilogramoAdicional: number;
  readonly valorDeclaradoMaximo: number;
  readonly volumenMaximo: number;
  readonly tasaIva: number;
  readonly factorVolumetrico?: number;
  readonly rangos: readonly {
    readonly desdeExclusivo: number;
    readonly hastaIncluido: number;
    readonly porcentaje: number;
  }[];
}

export interface QuoteResponse {
  readonly volumen: number;
  readonly valorBruto: number;
  readonly porcentajeRecargo: number;
  readonly cargoValorDeclarado: number;
  readonly subtotal: number;
  readonly porcentajeIva: number;
  readonly iva: number;
  readonly total: number;
}

export function mapQuoteParameters(response: QuoteParametersResponse): QuoteParameters {
  return {
    baseFare: response.tarifaBase,
    baseWeight: response.pesoBase,
    additionalKilogramFare: response.valorKilogramoAdicional,
    maximumDeclaredValue: response.valorDeclaradoMaximo,
    maximumVolume: response.volumenMaximo,
    vatRate: response.tasaIva,
    volumetricFactor: response.factorVolumetrico ?? null,
    ranges: response.rangos.map(
      (range: QuoteParametersResponse['rangos'][number]): DeclaredValueRange => ({
        from: range.desdeExclusivo,
        to: range.hastaIncluido,
        rate: range.porcentaje,
      }),
    ),
  };
}

export function sameQuoteParameters(left: QuoteParameters | null, right: QuoteParameters): boolean {
  return (
    left !== null &&
    left.baseFare === right.baseFare &&
    left.baseWeight === right.baseWeight &&
    left.additionalKilogramFare === right.additionalKilogramFare &&
    left.maximumDeclaredValue === right.maximumDeclaredValue &&
    left.maximumVolume === right.maximumVolume &&
    left.vatRate === right.vatRate &&
    left.volumetricFactor === right.volumetricFactor &&
    left.ranges.length === right.ranges.length &&
    left.ranges.every(
      (range: DeclaredValueRange, index: number): boolean =>
        range.from === right.ranges[index].from &&
        range.to === right.ranges[index].to &&
        range.rate === right.ranges[index].rate,
    )
  );
}

export function parseQuoteDraft(draft: QuoteDraft): QuoteInput {
  return {
    weight: parseDecimal(draft.weight),
    length: parseDecimal(draft.length),
    width: parseDecimal(draft.width),
    height: parseDecimal(draft.height),
    declaredValue: parseDecimal(draft.declaredValue),
  };
}

export function calculateEstimate(
  input: QuoteInput,
  parameters: QuoteParameters,
): QuoteResult | null {
  const values: readonly number[] = [
    input.weight,
    input.length,
    input.width,
    input.height,
    input.declaredValue,
  ];
  const volume: number = packageVolume(input);
  if (
    values.some((value: number): boolean => !Number.isFinite(value) || value <= 0) ||
    !Number.isInteger(input.declaredValue) ||
    volume > parameters.maximumVolume ||
    input.declaredValue > parameters.maximumDeclaredValue
  ) {
    return null;
  }
  const range: DeclaredValueRange | undefined = parameters.ranges.find(
    (range: DeclaredValueRange): boolean =>
      input.declaredValue > range.from && input.declaredValue <= range.to,
  );
  if (range === undefined) {
    return null;
  }
  // Match SQL precision (3 weight decimals, 2 money decimals, 6 rate decimals)
  // and decimal.Round(..., AwayFromZero) without binary floating point products.
  const extraWeight: bigint = scaledUnits(input.weight, 3) - scaledUnits(parameters.baseWeight, 3);
  const grossCents: bigint =
    scaledUnits(parameters.baseFare, 2) +
    roundPositiveFraction(
      (extraWeight > 0n ? extraWeight : 0n) * scaledUnits(parameters.additionalKilogramFare, 2),
      1000n,
    );
  const surchargeCents: bigint = roundPositiveFraction(
    grossCents * scaledUnits(range.rate, 6),
    1000000n,
  );
  const subtotalCents: bigint = grossCents + surchargeCents;
  const vatCents: bigint = roundPositiveFraction(
    subtotalCents * scaledUnits(parameters.vatRate, 6),
    1000000n,
  );
  return {
    volume,
    grossAmount: Number(grossCents) / 100,
    surchargeRate: range.rate,
    declaredValueSurcharge: Number(surchargeCents) / 100,
    subtotal: Number(subtotalCents) / 100,
    vatRate: parameters.vatRate,
    vat: Number(vatCents) / 100,
    total: Number(subtotalCents + vatCents) / 100,
  };
}

function scaledUnits(value: number, precision: number): bigint {
  return BigInt(value.toFixed(precision).replace('.', ''));
}

function roundPositiveFraction(numerator: bigint, denominator: bigint): bigint {
  return (numerator + denominator / 2n) / denominator;
}

export interface BillingDetails {
  readonly baseWeight: number;
  readonly baseFare: number;
  readonly additionalKilogramFare: number;
  readonly additionalWeight: number;
}

export function mapQuoteResult(response: QuoteResponse): QuoteResult {
  return {
    volume: response.volumen,
    grossAmount: response.valorBruto,
    surchargeRate: response.porcentajeRecargo,
    declaredValueSurcharge: response.cargoValorDeclarado,
    subtotal: response.subtotal,
    vatRate: response.porcentajeIva,
    vat: response.iva,
    total: response.total,
  };
}
