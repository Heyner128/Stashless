import { TestBed } from '@angular/core/testing';

import { SignupComponent } from './signup.component';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthenticationService } from '../../../shared/service/authentication.service';
import { of, throwError } from 'rxjs';
import { User } from '../../../shared/model/user';
import { InputTesting } from '../../../testing/input';
import { provideOAuthClient } from "angular-oauth2-oidc";

describe('SignupComponent', () => {
    const MOCK_USER: User = {
        username: 'testuser',
        email: 'testuser@test.com',
        authorities: ['USER'],
    };
    const MOCK_PASSWORD = 'Secret@pass1';

    let nativeElement: HTMLElement | null;
    let signupButton: HTMLButtonElement;
    let emailInput: HTMLInputElement;
    let usernameInput: HTMLInputElement;
    let passwordInput: HTMLInputElement;
    let matchingPasswordInput: HTMLInputElement;

    let component: SignupComponent;
    let harness: RouterTestingHarness;
    let router: Router;
    let authenticationService: AuthenticationService;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [SignupComponent],
            providers: [
                provideRouter([{
                        path: '**', component: SignupComponent
                    }]),
                provideHttpClient(withXhr()),
                provideOAuthClient(),
            ]
        })
            .compileComponents();

        harness = await RouterTestingHarness.create();
        component = await harness.navigateByUrl("/signup", SignupComponent);
        nativeElement = harness.routeNativeElement;
        router = TestBed.inject(Router);
        authenticationService = TestBed.inject(AuthenticationService);

        signupButton = nativeElement!.querySelector('button[type="submit"]') as HTMLButtonElement;
        emailInput = nativeElement!.querySelector('#email') as HTMLInputElement;
        usernameInput = nativeElement!.querySelector('#username') as HTMLInputElement;
        passwordInput = nativeElement!.querySelector('#password') as HTMLInputElement;
        matchingPasswordInput = nativeElement!.querySelector('#matchingPassword') as HTMLInputElement;
        harness.fixture.autoDetectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should redirect to login if the signup is successful', async () => {
        vi.spyOn(authenticationService, "signup").mockReturnValue(of(MOCK_USER));

        InputTesting.insertText(emailInput, MOCK_USER.email);
        InputTesting.insertText(usernameInput, MOCK_USER.username);
        InputTesting.insertText(passwordInput, MOCK_PASSWORD);
        InputTesting.insertText(matchingPasswordInput, MOCK_PASSWORD);

        signupButton.click();
        await harness.fixture.whenStable();


        expect(router.url).toBe("/login?created=");
    });

    it('should show an error under the confirmation if the passwords do not match', async () => {
        const signup = vi.spyOn(authenticationService, "signup").mockReturnValue(of(MOCK_USER));

        InputTesting.insertText(emailInput, MOCK_USER.email);
        InputTesting.insertText(usernameInput, MOCK_USER.username);
        InputTesting.insertText(passwordInput, MOCK_PASSWORD);
        InputTesting.insertText(matchingPasswordInput, `${MOCK_PASSWORD}randomstring`);

        signupButton.click();
        await harness.fixture.whenStable();

        expect(matchingPasswordInput.closest('.field')?.querySelector('.field-error')?.textContent).toBe("The passwords don’t match");
        expect(signup).not.toHaveBeenCalled();
    });

    it('should explain the password rules under the password when they are not met', async () => {
        const signup = vi.spyOn(authenticationService, "signup").mockReturnValue(of(MOCK_USER));

        InputTesting.insertText(emailInput, MOCK_USER.email);
        InputTesting.insertText(usernameInput, MOCK_USER.username);
        InputTesting.insertText(passwordInput, 'password');
        InputTesting.insertText(matchingPasswordInput, 'password');

        signupButton.click();
        await harness.fixture.whenStable();

        expect(passwordInput.closest('.field')?.querySelector('.field-error')?.textContent).toContain('At least 8 characters');
        expect(signup).not.toHaveBeenCalled();
    });

    it('should show an error message if the signup fails', async () => {
        vi.spyOn(authenticationService, "signup").mockReturnValue(throwError(() => new Error("Signup failed")));

        InputTesting.insertText(emailInput, MOCK_USER.email);
        InputTesting.insertText(usernameInput, MOCK_USER.username);
        InputTesting.insertText(passwordInput, MOCK_PASSWORD);
        InputTesting.insertText(matchingPasswordInput, MOCK_PASSWORD);

        signupButton.click();
        await harness.fixture.whenStable();

        const statusMessage = nativeElement!.querySelector(".signup-form__status") as HTMLDivElement;
        expect(statusMessage?.textContent).toBe("Signup failed");
    });
});
