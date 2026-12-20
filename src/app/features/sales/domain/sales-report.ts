export interface SaleResponse {
  readonly numeroGuia: number;
  readonly ciudadOrigen: string;
  readonly direccionOrigen: string;
  readonly ciudadDestino: string;
  readonly direccionDestino: string;
  readonly peso: number;
  readonly valorDeclarado: number;
  readonly tieneFactura: boolean;
}

export interface SalesReportResponse {
  readonly ventas: readonly SaleResponse[];
  readonly totalRegistros: number;
  readonly pagina: number;
  readonly tamanoPagina: number;
}

export interface Sale {
  readonly guideNumber: number;
  readonly originCity: string;
  readonly originAddress: string;
  readonly destinationCity: string;
  readonly destinationAddress: string;
  readonly weight: number;
  readonly declaredValue: number;
  readonly invoiceAvailable: boolean;
}

export interface SalesReport {
  readonly sales: readonly Sale[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

export function mapSalesReport(response: SalesReportResponse): SalesReport {
  return {
    sales: response.ventas.map((sale: SaleResponse): Sale => ({
      guideNumber: sale.numeroGuia,
      originCity: sale.ciudadOrigen,
      originAddress: sale.direccionOrigen,
      destinationCity: sale.ciudadDestino,
      destinationAddress: sale.direccionDestino,
      weight: sale.peso,
      declaredValue: sale.valorDeclarado,
      invoiceAvailable: sale.tieneFactura,
    })),
    total: response.totalRegistros,
    page: response.pagina,
    pageSize: response.tamanoPagina,
  };
}
