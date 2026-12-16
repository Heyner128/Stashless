import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, ViewEncapsulation, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { map } from 'rxjs';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { SegmentedComponent } from '../../../ui/segmented/segmented.component';
import { AuthenticationService } from '../../../../shared/service/authentication.service';

@Component({
  selector: 'app-user-badge',
  imports: [NgTemplateOutlet, SegmentedComponent, RouterLink, MatButtonModule, MatDialogModule, MatDividerModule, MatIconModule, MatListModule, MatMenuModule],
  templateUrl: './user-badge.component.html',
  styleUrl: './user-badge.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserBadgeComponent {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly dialog = inject(MatDialog);
  private readonly sheet = viewChild.required<TemplateRef<unknown>>('sheet');

  /** GitHub's phone breakpoint: below it the menu is a full-width sheet. */
  readonly phone = toSignal(
    inject(BreakpointObserver).observe('(max-width: 544px)').pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  readonly themes: { value: Theme; label: string; icon: string }[] = [
    { value: 'system', label: $localize`System`, icon: 'brightness_auto' },
    { value: 'light', label: $localize`Light`, icon: 'light_mode' },
    { value: 'dark', label: $localize`Dark`, icon: 'dark_mode' },
  ];
  /** Set before the app starts by the script in index.html, from localStorage. */
  readonly theme = signal<Theme>((this.root.dataset['theme'] as Theme | undefined) ?? 'system');

  constructor(
    private readonly authenticationService: AuthenticationService,
  ) {
  }

  getUsername() {
    return this.authenticationService.getUsername()
  }

  openSheet() {
    this.dialog.open(this.sheet(), {
      panelClass: 'user-sheet',
      position: { top: '0' },
      width: '100vw',
      maxWidth: '100vw',
      ariaLabel: $localize`User menu`,
    });
  }

  logout() {
    this.dialog.closeAll();
    this.authenticationService.logout();
  }

  /** styles.scss sets the colour scheme from data-theme; without it the browser's is used. */
  setTheme(theme: Theme) {
    this.theme.set(theme);
    if (theme === 'system') {
      delete this.root.dataset['theme'];
      localStorage.removeItem('theme');
    } else {
      this.root.dataset['theme'] = theme;
      localStorage.setItem('theme', theme);
    }
  }
}


type Theme = 'system' | 'light' | 'dark';
