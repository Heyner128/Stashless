import {AuthConfig} from "angular-oauth2-oidc";
import {environment} from "../environments/environment";

export function getOAuthConfig(): AuthConfig {
  return {
    issuer: environment.authUrl,
    // The app's base URL: /en/ or /es/ in production (one build per language), / in development.
    redirectUri: document.baseURI,
    clientId: 'stashless',
    responseType: 'code',
    scope: 'openid profile email offline_access',
    showDebugInformation: true
  }
}