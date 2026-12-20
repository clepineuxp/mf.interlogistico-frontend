import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_HOST } from '../../configuration/api-host.token';

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http: HttpClient = inject(HttpClient);
  private readonly host: string = inject(API_HOST);

  public get<Response>(path: string): Observable<Response> {
    return this.http.get<Response>(this.endpoint(path));
  }

  public post<Request, Response>(path: string, body: Request): Observable<Response> {
    return this.http.post<Response>(this.endpoint(path), body);
  }

  private endpoint(path: string): string {
    const endpoint: URL = new URL(path, this.host);
    if (endpoint.origin !== this.host) {
      throw new Error('API requests must target the configured backend origin.');
    }
    return endpoint.href;
  }
}
