import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { map } from 'rxjs';
import { UserBadgeComponent } from './user-badge/user-badge.component';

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
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutComponent {
  // Side navigation is docked on wide screens and an overlay (toggled by the menu button) on narrow ones.
  mobile = toSignal(
    inject(BreakpointObserver).observe('(max-width: 768px)').pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  private readonly sideNav = viewChild.required<MatSidenav>('sideNav');

  closeOnMobile() {
    if (this.mobile()) {
      this.sideNav().close();
    }
  }
}
