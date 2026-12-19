import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormGroup, FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { xsrfToken } from '../../../shared/util/xsrf-token';
import { ValidateDirective } from '../../../app/ui/validate/validate.directive';

/** Where the auth server sends a signed-in demo visitor next (the authorize request, or the app). */
type DemoResponse = { redirect: string } | null;

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatInputModule, ValidateDirective],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent implements OnInit {
  private readonly httpClient = inject(HttpClient);
  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;
  private readonly failedLogin = this.query.has('error');
  /** Just signed up (signup sends ?created): say so, and don't open the demo. */
  protected readonly created = this.query.has('created');

  loginForm = new FormGroup({
    username: new FormControl(''),
    password: new FormControl(''),
  });

  protected readonly environment = environment;
  protected readonly xsrfToken = xsrfToken;

  /** Until the server says whether this visitor goes straight to the demo, the form stays hidden. */
  readonly openingDemo = signal(!this.failedLogin && !this.created);

  /** False once the server answers 404: the demo is turned off there. */
  readonly demoAvailable = signal(true);

  // Spring Security sends a failed login back to /login?error.
  readonly statusMessage = signal<string | undefined>(
    this.failedLogin
      ? $localize`Wrong username or password.`
      : this.created
        ? $localize`Account created. Log in with your username and password.`
        : undefined,
  );

  /** A first visit opens the demo by itself; after logging out, or in with an account, it doesn't. */
  ngOnInit(): void {
    if (this.openingDemo()) this.demo(true);
  }

  tryDemo() {
    this.openingDemo.set(true);
    this.demo(false);
  }

  private demo(auto: boolean) {
    this.httpClient
      .post<DemoResponse>(`${environment.authUrl}/demo`, null, {
        params: auto ? { auto } : {},
        headers: { 'X-XSRF-TOKEN': xsrfToken() },
      })
      .subscribe({
        next: (response) => {
          if (response?.redirect) {
            window.location.assign(response.redirect);
          } else {
            this.openingDemo.set(false);
          }
        },
        error: (error: Error) => {
          if ((error.cause as HttpErrorResponse | undefined)?.status === 404) {
            this.demoAvailable.set(false);
          } else {
            this.statusMessage.set(error.message);
          }
          this.openingDemo.set(false);
        },
      });
  }
}
