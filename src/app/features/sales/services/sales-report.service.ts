import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClient } from '../../../shared/http/api-client.service';
import { SalesReport, SalesReportResponse, mapSalesReport } from '../domain/sales-report';

@Injectable({ providedIn: 'root' })
export class SalesReportService {
  private readonly api: ApiClient = inject(ApiClient);

  public getReport(page: number, pageSize: number): Observable<SalesReport> {
    const query: URLSearchParams = new URLSearchParams({
      pagina: String(page),
      tamanoPagina: String(pageSize),
    });
    return this.api
      .get<SalesReportResponse>('/api/reportes/ventas?' + query.toString())
      .pipe(map(mapSalesReport));
  }
}
