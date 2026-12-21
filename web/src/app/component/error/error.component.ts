import { DatePipe, Location } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { NoticeService } from '../../ui/notice/notice.service';

/** Seconds before a page that failed to load is tried again by itself. */
const RETRY_SECONDS = 8;

/**
 * Shown in place of a page that failed to load (route data `notFound` for a missing page or record),
 * with what was asked for, what happened and when, for support.
 */
@Component({
  selector: 'app-error',
  imports: [DatePipe, MatButtonModule, RouterLink],
  templateUrl: './error.component.html',
  styleUrl: './error.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorComponent {
  readonly notFound = !!inject(ActivatedRoute).snapshot.data['notFound'];
  private readonly location = inject(Location);
  private readonly notice = inject(NoticeService);

  /** The failed page's address: the error page keeps it in the address bar (skipLocationChange). */
  readonly address = this.location.path() || '/';
  readonly time = new Date();
  /** The response's status, which showErrorPage passes in the navigation's state (none: no answer). */
  private readonly status: number | undefined = inject(Router).currentNavigation()?.extras.state?.['status'];
  readonly what = this.notFound
    ? $localize`Not found (404)`
    : this.status
      ? $localize`Server error (${this.status}:status:)`
      : $localize`No answer from the server`;
  readonly secondsLeft = signal(RETRY_SECONDS);

  constructor() {
    if (this.notFound) return;
    const destroyRef = inject(DestroyRef);
    // ponytail: retries every 8 s for as long as the page stays open; add a backoff if that hammers a struggling server.
    afterNextRender(() => {
      const timer = setInterval(() => {
        this.secondsLeft.update((s) => s - 1);
        if (this.secondsLeft() === 0) {
          clearInterval(timer);
          this.retry();
        }
      }, 1000);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  back() {
    this.location.back();
  }

  /** The error page keeps the failed page's URL (skipLocationChange), so reloading retries it. */
  retry() {
    window.location.reload();
  }

  copyDetails() {
    const details = `${this.address}\n${this.what}\n${this.time.toISOString()}`;
    navigator.clipboard.writeText(details).then(() => this.notice.show($localize`Copied the details`));
  }
}
