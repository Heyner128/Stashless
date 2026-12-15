import { TestBed } from '@angular/core/testing';

import { UserBadgeComponent } from './user-badge.component';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthenticationService } from '../../../../shared/service/authentication.service';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { provideOAuthClient } from "angular-oauth2-oidc";
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatMenuHarness } from '@angular/material/menu/testing';

describe('UserBadgeComponent', () => {
    const MOCK_USERNAME = "testUser";


    let component: UserBadgeComponent;
    let harness: RouterTestingHarness;
    let router: Router;
    let authenticationService: AuthenticationService;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [UserBadgeComponent],
            providers: [
                provideOAuthClient(),
                provideHttpClient(withXhr()),
                provideRouter([{
                        path: '**', component: UserBadgeComponent
                    }])
            ]
        })
            .compileComponents();

        injectDependencies();
        stubAuthentication();
        await initializeRouter();
        harness.fixture.autoDetectChanges();
    });

    function injectDependencies() {
        router = TestBed.inject(Router);
        authenticationService = TestBed.inject(AuthenticationService);
    }

    function stubAuthentication() {
        vi.spyOn(authenticationService, "getUsername").mockReturnValue(MOCK_USERNAME);
    }

    async function initializeRouter() {
        harness = await RouterTestingHarness.create();
        component = await harness.navigateByUrl("/", UserBadgeComponent);
    }

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should show the authenticated username and the menu items', async () => {
        const menu = await TestbedHarnessEnvironment.loader(harness.fixture).getHarness(MatMenuHarness);
        await menu.open();
        expect(document.querySelector('.user-badge__menu')?.textContent).toContain(MOCK_USERNAME);
        const items = await Promise.all((await menu.getItems()).map((item) => item.getText()));
        expect(items).toHaveLength(2);
        expect(items[0]).toContain('Profile');
        expect(items[1]).toContain('Logout');
    });

    it('should link to the current page in the other languages in a localized build', async () => {
        const base = document.createElement('base');
        base.href = '/es/';
        document.head.appendChild(base);
        try {
            await router.navigateByUrl('/products?page=2');
            const localized = TestBed.createComponent(UserBadgeComponent).componentInstance;
            expect(localized.otherLanguages.map((language) => language.label)).toEqual(['English', 'Français']);
            expect(localized.languageHref('fr')).toBe('/fr/products?page=2');
        } finally {
            base.remove();
        }
    });

    it('should offer no language switch when served without a language prefix', () => {
        expect(component.otherLanguages).toEqual([]);
    });
});
