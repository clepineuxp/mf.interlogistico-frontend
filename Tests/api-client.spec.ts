import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_HOST } from '../src/app/configuration/api-host.token';
import { normalizeApiHost } from '../src/app/configuration/api-host';
import { environment } from '../src/app/configuration/environment.generated';
import { ApiClient } from '../src/app/shared/http/api-client.service';

describe('API configuration and client', (): void => {
  let client: ApiClient;
  let http: HttpTestingController;
  const host: string = normalizeApiHost(environment.apiHost);

  beforeEach((): void => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    client = TestBed.inject(ApiClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach((): void => http.verify());

  it('loads the generated HTTPS host', (): void => {
    expect(TestBed.inject(API_HOST)).toBe(host);
    expect(normalizeApiHost(`${host}/`)).toBe(host);
  });

  it.each([
    '',
    'invalid',
    'http://localhost:7092',
    'https://user@example.com',
    'https://user:password@example.com',
    'https://example.com/path',
    'https://example.com?query=1',
    'https://example.com#fragment',
  ])('rejects invalid or insecure host %s', (value: string): void => {
    expect((): string => normalizeApiHost(value)).toThrow();
  });

  it('performs a typed GET', (): void => {
    client
      .get<{ estado: string }>('/api/estado')
      .subscribe((response: { estado: string }): void => {
        expect(response.estado).toBe('Disponible');
      });
    const request: TestRequest = http.expectOne(`${host}/api/estado`);
    expect(request.request.method).toBe('GET');
    request.flush({ estado: 'Disponible' });
  });

  it('performs a typed POST with the original payload', (): void => {
    const payload: { name: string } = { name: 'Example' };
    client
      .post<{ name: string }, { id: number }>('/api/example', payload)
      .subscribe((response: { id: number }): void => {
        expect(response.id).toBe(1);
      });
    const request: TestRequest = http.expectOne(`${host}/api/example`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush({ id: 1 });
  });

  it.each(['https://external.example/api', '//external.example/api'])(
    'rejects cross origin requests: %s',
    (path: string): void => {
      expect((): unknown => client.get(path)).toThrow('configured backend origin');
    },
  );
});
