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

  it('should say something went wrong, with Try again and a link home', async () => {
    await harness.navigateByUrl('/error', ErrorComponent);
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')!.textContent).toContain('Something went wrong');
    expect(el.querySelector('button')!.textContent).toContain('Try again');
    expect(el.querySelector('a')!.getAttribute('href')).toBe('/');
  });

  it('should show not found for unknown URLs, with Go back', async () => {
    await harness.navigateByUrl('/no/such/page', ErrorComponent);
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')!.textContent).toContain('Page not found');
    expect(el.querySelector('button')!.textContent).toContain('Go back');
  });

  it('should send a 404 to not found and anything else to the error page, keeping the URL', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    showErrorPage(router, new Error('Gone', { cause: new HttpErrorResponse({ status: 404 }) }));
    expect(navigate).toHaveBeenLastCalledWith(['/not-found'], { skipLocationChange: true });
    showErrorPage(router, new Error('Boom', { cause: new HttpErrorResponse({ status: 500 }) }));
    expect(navigate).toHaveBeenLastCalledWith(['/error'], { skipLocationChange: true });
    showErrorPage(router, new Error('Offline'));
    expect(navigate).toHaveBeenLastCalledWith(['/error'], { skipLocationChange: true });
  });
});
