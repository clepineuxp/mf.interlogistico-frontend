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
    ranges: response.rangos.map(
      (range: QuoteParametersResponse['rangos'][number]): DeclaredValueRange => ({
        from: range.desdeExclusivo,
        to: range.hastaIncluido,
        rate: range.porcentaje,
      }),
    ),
  };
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
  const grossAmount: number = roundMoney(
    parameters.baseFare +
      Math.max(0, input.weight - parameters.baseWeight) * parameters.additionalKilogramFare,
  );
  const declaredValueSurcharge: number = roundMoney(grossAmount * range.rate);
  const subtotal: number = roundMoney(grossAmount + declaredValueSurcharge);
  const vat: number = roundMoney(subtotal * parameters.vatRate);
  return {
    volume,
    grossAmount,
    surchargeRate: range.rate,
    declaredValueSurcharge,
    subtotal,
    vatRate: parameters.vatRate,
    vat,
    total: roundMoney(subtotal + vat),
  };
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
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
