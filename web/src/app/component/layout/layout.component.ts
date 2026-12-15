import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { UserBadgeComponent } from './user-badge/user-badge.component';
import { AuthenticationService } from '../../../shared/service/authentication.service';

@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    UserBadgeComponent,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatSidenavModule,
    MatToolbarModule,
    DatePipe,
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutComponent {
  private readonly authenticationService = inject(AuthenticationService);

  /** Demo accounts are deleted after a week: every page says when. */
  readonly demoExpiresAt = this.authenticationService.demoExpiresAt();

  signup() {
    this.authenticationService.signupInstead();
  }

  readonly links = [
    { path: '/', label: $localize`Home`, icon: 'home' },
    { path: '/inventories', label: $localize`Inventories`, icon: 'source_environment' },
    { path: '/products', label: $localize`Products`, icon: 'pallet' },
  ];
}
