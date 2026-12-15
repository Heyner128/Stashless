import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatInputModule } from '@angular/material/input';
import { ChangeDetectionStrategy, Component, inject, signal, WritableSignal } from '@angular/core';
import { FormGroup, FormControl, ReactiveFormsModule} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {environment} from "../../../environments/environment";

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatInputModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {

  loginForm = new FormGroup({
    username: new FormControl(''),
    password: new FormControl('')
  })

  protected readonly environment = environment;

  // Spring Security sends a failed login back to /login?error.
  statusMessage: WritableSignal<string | undefined> = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.has('error')
      ? $localize`Wrong username or password.`
      : undefined,
  )

  constructor(
  ) {
  }

}
