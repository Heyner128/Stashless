import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditUserComponent } from './edit-user.component';
import {provideHttpClient, withXhr} from "@angular/common/http";
import {provideOAuthClient} from "angular-oauth2-oidc";
import { of } from 'rxjs';
import { AuthenticationService } from '../../../shared/service/authentication.service';
import { User } from '../../../shared/model/user';

const MOCK_USER: User = {
  username: 'test_user',
  email: 'test@test.com',
  authorities: ['USER'],
};

describe('EditUserComponent', () => {
  let component: EditUserComponent;
  let fixture: ComponentFixture<EditUserComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditUserComponent],
      providers: [
        provideOAuthClient(),
        provideHttpClient(withXhr())
      ]
    })
    .compileComponents();

    // Otherwise ngOnInit calls the real auth server.
    vi.spyOn(TestBed.inject(AuthenticationService), 'getCurrentUser').mockReturnValue(of(MOCK_USER));

    fixture = TestBed.createComponent(EditUserComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should fill the form with the current user', () => {
    expect(component.editUserForm.value).toMatchObject({
      email: MOCK_USER.email,
      username: MOCK_USER.username,
    });
  });
});
