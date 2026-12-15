import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError } from 'rxjs';

/**
 * Turns HTTP errors into an Error whose message can be shown to the user as is. The response is
 * kept as its `cause`, for callers that act on the status.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 0) {
        throw new Error($localize`The server can’t be reached. Check your connection and try again.`);
      }
      // The backends answer with problem details (RFC 9457): `detail` is a message for the user,
      // already in the language sent by languageInterceptor.
      const body = error.error;
      throw new Error(body?.detail ?? body?.message ?? $localize`Unknown error`, { cause: error });
    })
  );
};
