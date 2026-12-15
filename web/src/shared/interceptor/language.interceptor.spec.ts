import { TestBed } from '@angular/core/testing';
import { HttpEvent, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { LOCALE_ID } from '@angular/core';
import { Observable, of } from 'rxjs';

import { languageInterceptor } from './language.interceptor';

describe('languageInterceptor', () => {
  const interceptor: HttpInterceptorFn = (req, next) =>
    TestBed.runInInjectionContext(() => languageInterceptor(req, next));

  it('should ask for messages in the language of the build', () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'fr' }] });
    const next = vi.fn((req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> => of());

    interceptor(new HttpRequest('GET', '/api'), next).subscribe();

    expect(next.mock.calls[0][0].headers.get('Accept-Language')).toBe('fr');
  });
});
