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
import { BreakpointObserver } from '@angular/cdk/layout';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatDialog } from '@angular/material/dialog';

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
        const choices = Array.from(document.querySelectorAll('.user-badge__menu [role="radio"]')).map((b) => b.textContent?.trim());
        expect(choices).toEqual(['brightness_autoSystem', 'light_modeLight', 'dark_modeDark']);
    });

    it('should apply and remember the chosen theme, and forget it for the system one', async () => {
        const menu = await TestbedHarnessEnvironment.loader(harness.fixture).getHarness(MatMenuHarness);
        await menu.open();
        const dark = Array.from(document.querySelectorAll<HTMLButtonElement>('.user-badge__menu [role="radio"]')).find((b) => b.textContent?.includes('Dark'));
        dark!.click();
        expect(await menu.isOpen()).toBe(true);
        harness.detectChanges();
        expect(dark!.getAttribute('aria-checked')).toBe('true');
        expect(document.documentElement.dataset['theme']).toBe('dark');
        expect(localStorage.getItem('theme')).toBe('dark');
        expect(component.theme()).toBe('dark');

        component.setTheme('system');
        expect(document.documentElement.dataset['theme']).toBeUndefined();
        expect(localStorage.getItem('theme')).toBeNull();
    });

    describe('on a phone', () => {
        beforeEach(async () => {
            TestBed.resetTestingModule();
            await TestBed.configureTestingModule({
                imports: [UserBadgeComponent],
                providers: [
                    provideOAuthClient(),
                    provideHttpClient(withXhr()),
                    provideRouter([{ path: '**', component: UserBadgeComponent }]),
                    { provide: BreakpointObserver, useValue: { observe: () => of({ matches: true, breakpoints: {} }) } },
                ],
            }).compileComponents();
            injectDependencies();
            stubAuthentication();
            await initializeRouter();
            harness.fixture.autoDetectChanges();
        });

        it('should open a full-width sheet that the close button dismisses', async () => {
            const loader = TestbedHarnessEnvironment.documentRootLoader(harness.fixture);
            document.querySelector<HTMLButtonElement>('.user-badge__button')!.click();
            const sheet = await loader.getHarness(MatDialogHarness);
            expect(await sheet.getText()).toContain(MOCK_USERNAME);
            expect(document.querySelector('.user-sheet')).toBeTruthy();

            document.querySelector<HTMLButtonElement>('.user-sheet [aria-label="Close"]')!.click();
            await vi.waitFor(() => expect(TestBed.inject(MatDialog).openDialogs).toHaveLength(0));
        });
    });
});
