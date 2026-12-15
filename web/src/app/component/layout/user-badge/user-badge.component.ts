import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { AuthenticationService } from '../../../../shared/service/authentication.service';

@Component({
  selector: 'app-user-badge',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatMenuModule],
  templateUrl: './user-badge.component.html',
  styleUrl: './user-badge.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserBadgeComponent {
  constructor(
    private readonly authenticationService: AuthenticationService,
  ) {
  }

  getUsername() {
    return this.authenticationService.getUsername()
  }

  logout() {
    this.authenticationService.logout();
  }
}
