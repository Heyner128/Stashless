import { TestBed } from '@angular/core/testing';

import { LayoutComponent } from './layout.component';
import { provideRouter, Router } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthenticationService } from '../../../shared/service/authentication.service';
import { of } from 'rxjs';
import { InventoriesService } from '../../service/inventories.service';
import { provideOAuthClient } from "angular-oauth2-oidc";

describe('LayoutComponent', () => {
    let harness: RouterTestingHarness;
    let router: Router;
    let authenticationService: AuthenticationService;
    let inventoriesService: InventoriesService;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [LayoutComponent],
            providers: [
                provideHttpClient(withXhr()),
                provideRouter([{
                        path: '**', component: LayoutComponent
                    }]),
                provideOAuthClient(),
                provideAnimationsAsync(),
            ],
        }).compileComponents();

        injectDependencies();
        stubAuthentication();
        stubInventories();
        await initializeRouter();

        harness.fixture.autoDetectChanges();
    });

    function injectDependencies() {
        router = TestBed.inject(Router);
        authenticationService = TestBed.inject(AuthenticationService);
        inventoriesService = TestBed.inject(InventoriesService);
    }

    function stubAuthentication() {
        vi.spyOn(authenticationService, "isAuthenticated").mockReturnValue(true);
    }

    function stubInventories() {
        vi.spyOn(inventoriesService, "getInventories").mockReturnValue(of([]));
    }

    async function initializeRouter() {
        harness = await RouterTestingHarness.create();
        await harness.navigateByUrl("/", LayoutComponent);
    }


    it("should warn demo accounts when they are deleted, and only them", () => {
        expect(harness.routeNativeElement?.querySelector('.demo-banner')).toBeFalsy();

        vi.spyOn(authenticationService, "demoExpiresAt").mockReturnValue(new Date('2027-01-08T12:00:00Z'));
        const fixture = TestBed.createComponent(LayoutComponent);
        fixture.detectChanges();
        const banner: HTMLElement = fixture.nativeElement.querySelector('.demo-banner');

        expect(banner.textContent).toContain("demo account");
        expect(banner.textContent).toContain("January 8, 2027");
    });
});
