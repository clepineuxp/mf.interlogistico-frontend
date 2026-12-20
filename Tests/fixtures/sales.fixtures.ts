import {
  SaleResponse,
  SalesReportResponse,
} from '../../src/app/features/sales/domain/sales-report';

export function salesResponse(page: number = 1, total: number = 2): SalesReportResponse {
  const pageSize: number = 20;
  return {
    totalRegistros: total,
    pagina: page,
    tamanoPagina: pageSize,
    ventas: Array.from(
      { length: Math.max(0, Math.min(pageSize, total - (page - 1) * pageSize)) },
      (_value: unknown, index: number): SaleResponse => {
        const guide: number = 1000000 + total - (page - 1) * pageSize - index;
        return {
          numeroGuia: guide,
          ciudadOrigen: 'Bogotá D.C.',
          direccionOrigen: 'Calle 10 # 20-30',
          ciudadDestino: 'Medellín',
          direccionDestino: 'Carrera 50 # 10-20',
          peso: 4.125,
          valorDeclarado: 80000,
          tieneFactura: guide !== 1000001,
        };
      },
    ),
  };
}
