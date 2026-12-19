import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '../../../shared/service/authentication.service';
import { ValidateDirective } from '../../../app/ui/validate/validate.directive';

@Component({
  selector: 'auth-signup',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatInputModule, ValidateDirective],
  templateUrl: './signup.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignupComponent {
  private readonly authenticationService = inject(AuthenticationService);
  private readonly router = inject(Router);

  /** The server's rule (RegisterUserDto), checked before submitting. */
  protected readonly passwordPattern = '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}';
  protected readonly passwordRules = $localize`At least 8 characters, with an uppercase letter, a lowercase letter, a digit and one of @$!%*?&.`;

  signupForm = new FormGroup({
    email: new FormControl(''),
    username: new FormControl(''),
    password: new FormControl(''),
    matchingPassword: new FormControl(''),
  });

  readonly statusMessage = signal<string | undefined>(undefined);
  readonly saving = signal(false);

  /** Marks the confirmation invalid while it differs, so appValidate shows the error under it. */
  check(password: HTMLInputElement, matching: HTMLInputElement) {
    matching.setCustomValidity(matching.value && matching.value !== password.value ? $localize`The passwords don’t match` : '');
  }

  signup() {
    const { email, username, password, matchingPassword } = this.signupForm.value;
    if (!email || !username || !password || password !== matchingPassword) return;
    this.saving.set(true);
    this.statusMessage.set(undefined);
    this.authenticationService.signup({ email, username, password, matchingPassword }).subscribe({
      next: () => this.router.navigate(['/login'], { queryParams: { created: '' } }),
      error: (error: Error) => {
        this.statusMessage.set(error.message);
        this.saving.set(false);
      },
    });
  }
}
