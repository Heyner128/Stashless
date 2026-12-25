import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatInputModule } from '@angular/material/input';
import { AuthenticationService } from '../../../shared/service/authentication.service';
import { UpdateUser, User } from '../../../shared/model/user';
import { ValidateDirective } from '../../ui/validate/validate.directive';
import { NoticeService } from '../../ui/notice/notice.service';

type Status = { message?: string; error?: boolean; saving?: boolean };

/** The signed-in user's profile: their email and emails, and a password change that needs the current one. */
@Component({
  selector: 'app-edit-user',
  imports: [ReactiveFormsModule, ValidateDirective, MatButtonModule, MatCheckboxModule, MatInputModule, DatePipe],
  templateUrl: './edit-user.component.html',
  styleUrl: './edit-user.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditUserComponent implements OnInit {
  private readonly authenticationService = inject(AuthenticationService);
  private readonly notice = inject(NoticeService);

  /** Demo accounts can't be changed: the page only says when it's deleted. */
  readonly demoExpiresAt = this.authenticationService.demoExpiresAt();
  readonly username = signal('');
  readonly account = signal<Status>({});
  readonly password = signal<Status>({});

  readonly accountForm = new FormGroup({
    email: new FormControl('', { nonNullable: true }),
    lowStockEmail: new FormControl(true, { nonNullable: true }),
  });

  readonly passwordForm = new FormGroup({
    oldPassword: new FormControl('', { nonNullable: true }),
    newPassword: new FormControl('', { nonNullable: true }),
    newMatchingPassword: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.authenticationService.getCurrentUser().subscribe((user) => this.show(user));
  }

  signup() {
    this.authenticationService.signupInstead();
  }

  saveAccount() {
    this.save(this.account, { lowStockEmail: this.accountForm.getRawValue().lowStockEmail }, $localize`Account saved.`, (user) => this.show(user));
  }

  /** Marks the confirmation invalid while it differs, so appValidate shows the error under it. */
  check(password: HTMLInputElement, matching: HTMLInputElement) {
    matching.setCustomValidity(matching.value && matching.value !== password.value ? $localize`The new passwords don’t match.` : '');
  }

  changePassword() {
    const passwords = this.passwordForm.getRawValue();
    if (passwords.newPassword !== passwords.newMatchingPassword) return;
    this.save(this.password, passwords, $localize`Password changed.`, () => this.passwordForm.reset());
  }

  private show(user: User) {
    this.username.set(user.username);
    this.accountForm.reset({ email: user.email, lowStockEmail: user.lowStockEmail ?? true });
  }

  private save(status: typeof this.account, extra: Partial<UpdateUser>, done: string, then: (user: User) => void) {
    status.set({ saving: true });
    this.authenticationService.updateUser({
      username: this.username(),
      email: this.accountForm.getRawValue().email,
      ...extra,
    }).subscribe({
      next: (user) => {
        then(user);
        status.set({});
        this.notice.show(done);
      },
      error: (error: Error) => status.set({ message: error.message, error: true }),
    });
  }
}
