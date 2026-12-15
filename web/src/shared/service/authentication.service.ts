import { HttpClient, HttpResponse } from '@angular/common/http';
import {afterNextRender, inject, Injectable, PLATFORM_ID} from '@angular/core';
import { environment } from '../../environments/environment';
import {catchError, map, Observable, of, switchMap, tap} from 'rxjs';
import { User, NewUser, UpdateUser } from '../model/user';
import {OAuthService} from "angular-oauth2-oidc";
import {fromPromise} from "rxjs/internal/observable/innerFrom";
import {isPlatformBrowser} from "@angular/common";
import {getOAuthConfig} from "../oauth.config";

type UserInfo = {
  sub: string;
  aud: string;
  azp: string;
  auth_time: number;
  iss: string;
  exp: number;
  iat: number;
  nonce: string;
  jti: string;
  sid: string;
  /** Set for demo accounts: when the account is deleted (ISO-8601). */
  demo_expires_at?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthenticationService {

  private readonly platformId = inject(PLATFORM_ID);
  private reauthenticating = false;

  constructor(
    private readonly httpClient: HttpClient,
    private readonly oauthService: OAuthService,
  ) {
    if(isPlatformBrowser(this.platformId)) {
      this.oauthService.configure(getOAuthConfig());
    }
  }

  getUsername(): string | undefined {
    return (this.oauthService.getIdentityClaims() as UserInfo)?.sub;
  }

  /** When the signed-in demo account is deleted; `undefined` for real accounts. */
  demoExpiresAt(): Date | undefined {
    try {
      const expiresAt = (this.oauthService.getIdentityClaims() as UserInfo | null)?.demo_expires_at;
      return expiresAt ? new Date(expiresAt) : undefined;
    } catch {
      return undefined; // No token storage when rendering on the server.
    }
  }

  /**
   * Leaves the demo for the signup page. Only the app's tokens are dropped: logging in with the
   * new account replaces the auth server's demo session.
   */
  signupInstead(): void {
    this.oauthService.logOut(true);
    window.location.assign(`${environment.authUrl}/signup`);
  }

  isAuthenticated(): boolean {
    try {
      return this.oauthService.hasValidAccessToken() && this.oauthService.hasValidIdToken();
    } catch {
      return false;
    }
  }

  login(): Observable<boolean> {
    return fromPromise(this.oauthService.loadDiscoveryDocumentAndLogin({state: window.location.href}));
  }

  /**
   * Drops the stored tokens and starts a new login, coming back to the current page. With the
   * auth server's session still alive this is a quick round trip; otherwise the login page shows.
   */
  reauthenticate(): void {
    if (this.reauthenticating) {
      return;
    }
    this.reauthenticating = true;
    this.oauthService.logOut(true);
    this.login().subscribe();
  }

  /** The app path the login started from (see `login`), once back from the auth server. */
  returnPath(): string | undefined {
    // The library hands the state back still URL-encoded once.
    const href = this.oauthService.state && decodeURIComponent(this.oauthService.state);
    const base = document.baseURI;
    return href?.startsWith(base) && href !== base ? `/${href.slice(base.length)}` : undefined;
  }

  /**
   * Ends the auth server's session too, so the next visit asks for the password again. Its logout
   * URL comes from the discovery document, which a reloaded page hasn't loaded yet.
   */
  logout(): void {
    this.oauthService.loadDiscoveryDocument().finally(() => this.oauthService.logOut());
  }

  getAccessToken(): string {
    return this.oauthService.getAccessToken();
  }

  isAccessTokenExpired(): boolean {
    return !!this.getAccessToken() && !this.oauthService.hasValidAccessToken();
  }

  signup(newUser: NewUser): Observable<User> {
    return this.httpClient
      .post(
        `${environment.authUrl}/users`,
        newUser,
        {
          observe: 'response',
        }
      )
      .pipe(
        map(
          response => response.body as User
        )
      );
  }

  getCurrentUser() {
    return this.httpClient
      .get(
        `${environment.authUrl}/users/${this.getUsername()}`,
        {
          observe: 'response',
        }
      )
      .pipe(
        map(
          response => response.body as User
        )
      );
  }

  updateUser(user: UpdateUser): Observable<User> {
    return this.httpClient.put<User>(`${environment.authUrl}/users/${this.getUsername()}`, user);
  }
}
