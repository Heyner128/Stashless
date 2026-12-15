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
    let component: LayoutComponent;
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
        component = await harness.navigateByUrl("/", LayoutComponent);
    }

    it("should create", () => {
        expect(component).toBeTruthy();
    });

    it("should warn demo accounts when they are deleted, and only them", () => {
        expect(harness.routeNativeElement?.querySelector('.demo-banner')).toBeFalsy();

        vi.spyOn(authenticationService, "demoExpiresAt").mockReturnValue(new Date('2027-01-08T12:00:00Z'));
        const fixture = TestBed.createComponent(LayoutComponent);
        fixture.detectChanges();
        const banner: HTMLElement = fixture.nativeElement.querySelector('.demo-banner');

        expect(banner.textContent).toContain("demo account");
        expect(banner.textContent).toContain("January 8, 2027");
    });

    it('should go to / when clicking on the logo', async () => {
        const logo = harness.routeNativeElement!.querySelector('a.header__logo') as HTMLAnchorElement;
        expect(logo).toBeTruthy();
        logo.click();
        await harness.fixture.whenStable();
        expect(router.url).toBe('/');
    });

    it('should go to / when clicking on the home link', async () => {
        const homeLink = searchForNavigationLink('Home');
        expect(homeLink).toBeTruthy();
        homeLink!.click();
        await harness.fixture.whenStable();
        expect(router.url).toBe('/');
    });

    function searchForNavigationLink(linkText: string): HTMLAnchorElement | undefined {
        const links: HTMLAnchorElement[] = Array.from(harness.routeNativeElement!.querySelectorAll('.nav a'));
        return links.find(link => link.textContent?.includes(linkText));
    }

    it('should go to /inventories when clicking on the inventories link', async () => {
        const inventoriesLink = searchForNavigationLink('Inventories');
        expect(inventoriesLink).toBeTruthy();
        inventoriesLink!.click();
        await harness.fixture.whenStable();
        expect(router.url).toBe('/inventories');
    });
});
