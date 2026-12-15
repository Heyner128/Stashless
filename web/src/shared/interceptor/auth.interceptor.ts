import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, EMPTY, throwError } from 'rxjs';
import { AuthenticationService } from '../service/authentication.service';

/**
 * Sends the access token, and logs in again when it has expired or the server rejects it (it
 * expired by the server's clock, or the auth server restarted and its signing key changed).
 * Moving between pages doesn't rerun the login guard, so this is where an expired session shows.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authenticationService = inject(AuthenticationService);
  if (authenticationService.isAccessTokenExpired()) {
    authenticationService.reauthenticate();
    return EMPTY;
  }
  if (!authenticationService.isAuthenticated()) {
    return next(req);
  }
  const authorized = req.clone({ setHeaders: { Authorization: `Bearer ${authenticationService.getAccessToken()}` } });
  return next(authorized).pipe(
    catchError((error) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        authenticationService.reauthenticate();
        return EMPTY;
      }
      return throwError(() => error);
    })
  );
};
