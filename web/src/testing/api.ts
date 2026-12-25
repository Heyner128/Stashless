import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, Observable } from 'rxjs';
import { environment } from '../environments/environment';
import { AuthenticationService } from '../shared/service/authentication.service';

/** The API base for the signed-in test user, "ana". */
export const API = `${environment.apiBaseUrl}/users/ana`;

/** One service call and the request it must send; `reply` is what the API answers. */
export interface ApiCall<S> {
  name: string;
  call: (service: S) => Observable<unknown>;
  method: string;
  url: string;
  body?: unknown;
  reply?: Parameters<TestRequest['flush']>[0];
  /** What the call gives back; the reply when left out. */
  returns?: unknown;
}

/** Checks each call sends its method, URL and body, and gives back what the API answers. */
export function describeApiCalls<S>(service: new (...args: never[]) => S, calls: ApiCall<S>[]) {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthenticationService, useValue: { getUsername: () => 'ana' } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it.each(calls)('$name', async ({ call, method, url, body = null, reply = {}, returns }) => {
    const result = firstValueFrom(call(TestBed.inject(service)));
    const request = http.expectOne({ method, url });
    expect(request.request.body).toEqual(body);
    request.flush(reply);
    expect(await result).toEqual(returns === undefined ? reply : returns);
  });
}
