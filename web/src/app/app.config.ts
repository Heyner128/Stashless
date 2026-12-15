import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';


import { routes } from './app.routes';
import { provideClientHydration, withEventReplay, withNoIncrementalHydration } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { requestedWithInterceptor } from '../shared/interceptor/requested-with.interceptor';
import { authInterceptor } from '../shared/interceptor/auth.interceptor';
import { errorInterceptor } from '../shared/interceptor/error.interceptor';
import { languageInterceptor } from '../shared/interceptor/language.interceptor';
import {provideOAuthClient} from "angular-oauth2-oidc";
import { provideMaterial } from '../shared/material.config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(
      // authInterceptor innermost: it must see the raw 401 before errorInterceptor turns it into a message.
      withInterceptors([requestedWithInterceptor, languageInterceptor, errorInterceptor, authInterceptor]),
      withFetch()
    ),
    provideClientHydration(withEventReplay(), withNoIncrementalHydration()),
    provideOAuthClient(),
    provideMaterial(),
    provideAnimationsAsync()]
};
