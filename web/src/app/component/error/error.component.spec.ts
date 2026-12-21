import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ErrorComponent } from './error.component';
import { showErrorPage } from '../../../shared/util/error-page';

describe('ErrorComponent', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([
        { path: 'error', component: ErrorComponent },
        { path: 'not-found', component: ErrorComponent, data: { notFound: true } },
        { path: '**', component: ErrorComponent, data: { notFound: true } },
      ])],
    });
    harness = await RouterTestingHarness.create();
  });

  it('should say the page couldn’t load, with the details, Try now and a link home', async () => {
    const router = TestBed.inject(Router);
    await router.navigate(['/error'], { state: { status: 503 } });
    harness.detectChanges();
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')!.textContent).toContain('This page couldn’t load');
    expect(el.querySelector('.details')!.textContent).toContain('Server error (503)');
    expect(el.querySelector('.details__code')!.textContent).toBe('/error');
    expect(el.querySelector('a')!.getAttribute('href')).toBe('/');
    expect(el.querySelector('button[matButton="filled"]')!.textContent).toContain('Try now');
    expect(el.textContent).toContain('in 8 seconds');
  });

  it('should say no answer when the error had no response', async () => {
    await harness.navigateByUrl('/error', ErrorComponent);
    expect(harness.routeNativeElement!.querySelector('.details')!.textContent).toContain('No answer from the server');
  });

  it('should show not found for unknown URLs, with the address and Go back', async () => {
    await harness.navigateByUrl('/no/such/page', ErrorComponent);
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')!.textContent).toContain('Page not found');
    expect(el.querySelector('.details__code')!.textContent).toBe('/no/such/page');
    expect(el.querySelector('.details')!.textContent).toContain('Not found (404)');
    expect(el.querySelector('button[matButton="filled"]')!.textContent).toContain('Go back');
    expect(el.textContent).not.toContain('Trying again');
  });

  it('should send a 404 to not found and anything else to the error page, keeping the URL', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    showErrorPage(router, new Error('Gone', { cause: new HttpErrorResponse({ status: 404 }) }));
    expect(navigate).toHaveBeenLastCalledWith(['/not-found'], { skipLocationChange: true, state: { status: 404 } });
    showErrorPage(router, new Error('Boom', { cause: new HttpErrorResponse({ status: 500 }) }));
    expect(navigate).toHaveBeenLastCalledWith(['/error'], { skipLocationChange: true, state: { status: 500 } });
    showErrorPage(router, new Error('Offline'));
    expect(navigate).toHaveBeenLastCalledWith(['/error'], { skipLocationChange: true, state: { status: undefined } });
  });
});
