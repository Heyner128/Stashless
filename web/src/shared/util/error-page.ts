import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';

/**
 * Shows the error page in place of the current one, keeping its URL so reloading retries; an error
 * whose response was a 404 (see errorInterceptor) shows "Page not found" instead. The status (none when
 * the server didn't answer) goes along in the navigation's state, for the page's details.
 */
export function showErrorPage(router: Router, error?: unknown) {
  const status = ((error as Error | undefined)?.cause as HttpErrorResponse | undefined)?.status;
  router.navigate([status === 404 ? '/not-found' : '/error'], { skipLocationChange: true, state: { status } });
}
