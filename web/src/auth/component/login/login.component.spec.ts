import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { errorInterceptor } from '../../../shared/interceptor/error.interceptor';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { LoginComponent } from './login.component';
import { environment } from '../../../environments/environment';

describe('LoginComponent', () => {
  let http: HttpTestingController;

  function create() {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.autoDetectChanges();
    return fixture;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should ask for the demo first, and show the form when the visitor has opted out', async () => {
    const fixture = create();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Opening the demo');

    http.expectOne(`${environment.authUrl}/demo?auto=true`).flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();

    expect(element.querySelector('h1')?.textContent).toContain('Login to Stashless');
    expect(element.textContent).toContain('Try the demo');
  });

  it('should open the demo without auto when asked to', async () => {
    const fixture = create();
    http.expectOne(`${environment.authUrl}/demo?auto=true`).flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();

    fixture.componentInstance.tryDemo();

    const request = http.expectOne(`${environment.authUrl}/demo`);
    expect(request.request.method).toBe('POST');
    expect(fixture.componentInstance.openingDemo()).toBe(true);
  });

  it('should hide the demo when the server has it turned off', async () => {
    const fixture = create();
    const element: HTMLElement = fixture.nativeElement;
    http.expectOne(`${environment.authUrl}/demo?auto=true`).flush(null, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(element.querySelector('h1')?.textContent).toContain('Login to Stashless');
    expect(element.textContent).not.toContain('Try the demo');
    expect(element.querySelector('.login-form__status')).toBeNull();
  });
});
