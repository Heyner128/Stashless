import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, HttpEvent, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';

import { authInterceptor } from './auth.interceptor';
import { AuthenticationService } from '../service/authentication.service';

describe('authInterceptor', () => {
  const interceptor: HttpInterceptorFn = (req, next) =>
    TestBed.runInInjectionContext(() => authInterceptor(req, next));
  const request = new HttpRequest('GET', '/api/users/me/products');
  let authentication: {
    isAuthenticated: ReturnType<typeof vi.fn>;
    isAccessTokenExpired: ReturnType<typeof vi.fn>;
    getAccessToken: ReturnType<typeof vi.fn>;
    reauthenticate: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    authentication = {
      isAuthenticated: vi.fn(() => true),
      isAccessTokenExpired: vi.fn(() => false),
      getAccessToken: vi.fn(() => 'token'),
      reauthenticate: vi.fn(),
    };
    TestBed.configureTestingModule({ providers: [{ provide: AuthenticationService, useValue: authentication }] });
  });

  function run(next: (req: HttpRequest<unknown>) => Observable<HttpEvent<unknown>>) {
    const nextSpy = vi.fn(next);
    const result = { values: [] as unknown[], error: undefined as unknown, completed: false };
    interceptor(request, nextSpy).subscribe({
      next: (value) => result.values.push(value),
      error: (error) => (result.error = error),
      complete: () => (result.completed = true),
    });
    return { nextSpy, ...result };
  }

  it('should send the access token', () => {
    const { nextSpy } = run(() => of(new HttpResponse()));
    expect(nextSpy.mock.calls[0][0].headers.get('Authorization')).toBe('Bearer token');
  });

  it('should log in again, not fail, when the API rejects the token', () => {
    const result = run(() => throwError(() => new HttpErrorResponse({ status: 401 })));
    expect(authentication.reauthenticate).toHaveBeenCalled();
    expect(result.error).toBeUndefined();
    expect(result.completed).toBe(true);
  });

  it('should pass other errors on', () => {
    const result = run(() => throwError(() => new HttpErrorResponse({ status: 404 })));
    expect(authentication.reauthenticate).not.toHaveBeenCalled();
    expect(result.error).toBeInstanceOf(HttpErrorResponse);
  });

  it('should log in again without sending the request when the token has expired', () => {
    authentication.isAuthenticated.mockReturnValue(false);
    authentication.isAccessTokenExpired.mockReturnValue(true);
    const { nextSpy, completed } = run(() => of(new HttpResponse()));
    expect(nextSpy).not.toHaveBeenCalled();
    expect(authentication.reauthenticate).toHaveBeenCalled();
    expect(completed).toBe(true);
  });

  it('should send requests without a token when logged out', () => {
    authentication.isAuthenticated.mockReturnValue(false);
    const { nextSpy } = run(() => of(new HttpResponse()));
    expect(nextSpy.mock.calls[0][0].headers.has('Authorization')).toBe(false);
  });
});
