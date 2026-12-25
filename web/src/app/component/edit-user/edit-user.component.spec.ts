import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditUserComponent } from './edit-user.component';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideOAuthClient } from 'angular-oauth2-oidc';
import { of, throwError } from 'rxjs';
import { AuthenticationService } from '../../../shared/service/authentication.service';
import { User } from '../../../shared/model/user';
import { NoticeService } from '../../ui/notice/notice.service';

const MOCK_USER: User = {
  username: 'test_user',
  email: 'test@test.com',
  authorities: ['USER'],
  lowStockEmail: true,
};

describe('EditUserComponent', () => {
  let component: EditUserComponent;
  let fixture: ComponentFixture<EditUserComponent>;
  let authentication: AuthenticationService;
  let notice: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditUserComponent],
      providers: [provideOAuthClient(), provideHttpClient(withXhr())],
    }).compileComponents();

    authentication = TestBed.inject(AuthenticationService);
    notice = vi.spyOn(TestBed.inject(NoticeService), 'show').mockImplementation(() => {});
    // Otherwise ngOnInit calls the real auth server.
    vi.spyOn(authentication, 'getCurrentUser').mockReturnValue(of(MOCK_USER));

    fixture = TestBed.createComponent(EditUserComponent);
    component = fixture.componentInstance;
    fixture.autoDetectChanges();
  });

  it('should show the current user', () => {
    expect(component.accountForm.value).toEqual({ email: MOCK_USER.email, lowStockEmail: true });
    expect(fixture.nativeElement.textContent).toContain(MOCK_USER.username);
  });

  it('should save the email and the low-stock email setting', () => {
    const update = vi.spyOn(authentication, 'updateUser').mockReturnValue(of({ ...MOCK_USER, email: 'new@test.com', lowStockEmail: false }));
    component.accountForm.setValue({ email: 'new@test.com', lowStockEmail: false });

    component.saveAccount();

    expect(update).toHaveBeenCalledWith({ username: MOCK_USER.username, email: 'new@test.com', lowStockEmail: false });
    expect(notice).toHaveBeenCalledWith('Account saved.');
    expect(component.accountForm.value.lowStockEmail).toBe(false);
    expect(component.account()).toEqual({});
    expect(component.accountForm.pristine).toBe(true);
  });

  it('should change the password and clear the fields', () => {
    const update = vi.spyOn(authentication, 'updateUser').mockReturnValue(of(MOCK_USER));
    const passwords = { oldPassword: 'Old@pass1', newPassword: 'New@pass1', newMatchingPassword: 'New@pass1' };
    component.passwordForm.setValue(passwords);

    component.changePassword();

    expect(update).toHaveBeenCalledWith({ username: MOCK_USER.username, email: MOCK_USER.email, ...passwords });
    expect(notice).toHaveBeenCalledWith('Password changed.');
    expect(component.passwordForm.getRawValue().oldPassword).toBe('');
  });

  it('should not send mismatched new passwords', () => {
    const update = vi.spyOn(authentication, 'updateUser');
    component.passwordForm.setValue({ oldPassword: 'Old@pass1', newPassword: 'New@pass1', newMatchingPassword: 'Other@pass1' });

    component.changePassword();

    expect(update).not.toHaveBeenCalled();
  });

  it('should mark a different confirmation invalid, for the error under the field', () => {
    const element: HTMLElement = fixture.nativeElement;
    const password = element.querySelector<HTMLInputElement>('#new-password')!;
    const matching = element.querySelector<HTMLInputElement>('#new-matching-password')!;
    password.value = 'New@pass1';
    matching.value = 'Other@pass1';
    matching.dispatchEvent(new Event('input'));
    expect(matching.validationMessage).toBe('The new passwords don’t match.');
    matching.value = 'New@pass1';
    matching.dispatchEvent(new Event('input'));
    expect(matching.validity.valid).toBe(true);
  });

  it("should show the server's message when the change is rejected", () => {
    vi.spyOn(authentication, 'updateUser').mockReturnValue(throwError(() => new Error('The current password isn’t correct.')));
    component.passwordForm.setValue({ oldPassword: 'wrong', newPassword: 'New@pass1', newMatchingPassword: 'New@pass1' });

    component.changePassword();

    expect(component.password()).toEqual({ message: 'The current password isn’t correct.', error: true });
  });

  it('should show a demo account read-only', () => {
    vi.spyOn(authentication, 'demoExpiresAt').mockReturnValue(new Date('2027-01-08T12:00:00Z'));
    const demoFixture = TestBed.createComponent(EditUserComponent);
    demoFixture.autoDetectChanges();
    const element: HTMLElement = demoFixture.nativeElement;

    expect(element.textContent).toContain('January 8, 2027');
    expect(element.querySelector('#email')).toBeNull();
    expect(element.querySelector('#old-password')).toBeNull();

    const signup = vi.spyOn(authentication, 'signupInstead').mockImplementation(() => undefined);
    element.querySelector<HTMLButtonElement>('button')!.click();
    expect(signup).toHaveBeenCalled();
  });
});
