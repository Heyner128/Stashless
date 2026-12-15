/**
 * The auth server's CSRF token, from the XSRF-TOKEN cookie it sets on its pages. Angular's own
 * XSRF support only covers relative URLs, and the auth URL is absolute.
 */
export function xsrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : '';
}
