import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';

/** Shown in place of a page that failed to load (route data `notFound` for a missing page or record). */
@Component({
  selector: 'app-error',
  imports: [MatButtonModule, RouterLink],
  templateUrl: './error.component.html',
  styleUrl: './error.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorComponent {
  readonly notFound = !!inject(ActivatedRoute).snapshot.data['notFound'];
  private readonly location = inject(Location);

  back() {
    this.location.back();
  }

  /** The error page keeps the failed page's URL (skipLocationChange), so reloading retries it. */
  retry() {
    window.location.reload();
  }
}
