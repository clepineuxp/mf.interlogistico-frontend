export interface PackageDimensions {
  readonly length: number;
  readonly width: number;
  readonly height: number;
}

export function parseDecimal(value: string): number {
  return Number(value.replace(',', '.'));
}

export function packageVolume<Dimensions extends PackageDimensions>(input: Dimensions): number {
  return Math.round(input.length * input.width * input.height * 1_000_000_000) / 1_000_000_000;
}
