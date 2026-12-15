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
        expect(items).toHaveLength(3);
        expect(items[0]).toContain('Profile');
        expect(items[1]).toContain('Theme');
        expect(items[2]).toContain('Logout');
    });

    it('should apply and remember the chosen theme, and forget it for the system one', async () => {
        const menu = await TestbedHarnessEnvironment.loader(harness.fixture).getHarness(MatMenuHarness);
        await menu.open();
        await menu.clickItem({ text: /Theme/ }, { text: /Dark/ });
        expect(document.documentElement.dataset['theme']).toBe('dark');
        expect(localStorage.getItem('theme')).toBe('dark');
        expect(component.theme()).toBe('dark');

        component.setTheme('system');
        expect(document.documentElement.dataset['theme']).toBeUndefined();
        expect(localStorage.getItem('theme')).toBeNull();
    });
});
