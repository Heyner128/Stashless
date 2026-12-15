import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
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
  private readonly router = inject(Router);

  /**
   * The other languages' builds, for the language switch. Each language is served under /<code>/;
   * `ng serve` serves only one, at /, so there is nothing to switch to there.
   */
  readonly otherLanguages = otherLanguages(new URL(inject(DOCUMENT).baseURI).pathname);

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

  /** The current page in the language [code]. */
  languageHref(code: string): string {
    return `/${code}${this.router.url}`;
  }
}

/** Same codes as `i18n` in angular.json; each language is named in itself. */
const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
];

function otherLanguages(basePath: string) {
  const current = LANGUAGES.find(({ code }) => basePath === `/${code}/`);
  return current ? LANGUAGES.filter((language) => language !== current) : [];
}
