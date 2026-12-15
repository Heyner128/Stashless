import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject, signal } from '@angular/core';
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
  private readonly root = inject(DOCUMENT).documentElement;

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

  logout() {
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
