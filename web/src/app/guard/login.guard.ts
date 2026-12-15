import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { map } from 'rxjs';
import { AuthenticationService } from '../../shared/service/authentication.service';

export const loginGuard: CanActivateFn = () => {
  const authenticationService = inject(AuthenticationService);
  const router = inject(Router);
  if (authenticationService.isAuthenticated()) {
    return true;
  }
  // Back from the auth server on the redirect URI (the app's root): resume the page the login
  // started from.
  return authenticationService.login().pipe(
    map((loggedIn) => {
      const returnPath = authenticationService.returnPath();
      return loggedIn && returnPath ? router.parseUrl(returnPath) : loggedIn;
    })
  );
};
