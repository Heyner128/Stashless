import { expect, test } from './fixtures';

// The login pages and the messages from the backends follow the browser's language (Accept-Language),
// falling back to English for a language Stashless doesn't speak.
const languages = [
  {
    browser: 'es-ES', path: 'es',
    login: 'Iniciar sesión', loginButton: 'Iniciar sesión', signupLink: 'Crea una cuenta',
    signup: 'Crea tu cuenta', signupButton: 'Crear cuenta',
    email: 'Correo electrónico', username: 'Usuario', password: 'Contraseña', confirmation: 'Confirmar contraseña',
    created: 'Cuenta creada.', taken: 'Ese correo o nombre de usuario ya está en uso.',
    wrongLogin: 'Usuario o contraseña incorrectos.',
  },
  {
    browser: 'fr-FR', path: 'fr',
    login: 'Se connecter', loginButton: 'Se connecter', signupLink: 'Créer un compte',
    signup: 'Créez votre compte', signupButton: 'Créer le compte',
    email: 'E-mail', username: 'Nom d’utilisateur', password: 'Mot de passe', confirmation: 'Confirmer le mot de passe',
    created: 'Compte créé.', taken: 'Cette adresse e-mail ou ce nom d’utilisateur est déjà utilisé.',
    wrongLogin: 'Nom d’utilisateur ou mot de passe incorrect.',
  },
  {
    browser: 'de-DE', path: 'en',
    login: 'Log in', loginButton: 'Log in', signupLink: 'Create an account',
    signup: 'Create your account', signupButton: 'Create account',
    email: 'Email', username: 'Username', password: 'Password', confirmation: 'Confirm password',
    created: 'Account created.', taken: 'That email or username is already taken.',
    wrongLogin: 'Wrong username or password.',
  },
];

for (const l of languages) {
  test.describe(`browser in ${l.browser}`, () => {
    test.use({ locale: l.browser });

    test(`login pages and their errors are in /${l.path}/`, async ({ page }) => {
      await page.goto('/');
      await expect(page).toHaveURL(new RegExp(`/auth/${l.path}/login`));
      await expect(page.getByRole('heading', { name: l.login })).toBeVisible();

      // Signing up twice with one username: the second is refused by the authorization server,
      // in the page's language.
      const username = `taken${l.path}${Date.now()}${Math.floor(Math.random() * 1000)}`;
      for (const attempt of [1, 2]) {
        await page.getByRole('link', { name: l.signupLink }).click();
        await expect(page).toHaveURL(new RegExp(`/auth/${l.path}/signup`));
        await expect(page.getByRole('heading', { name: l.signup })).toBeVisible();
        // The form's first update (bindings, and the controls writing their empty values) comes
        // just after the page shows: wait for it, or it wipes what was already typed.
        await expect(page.getByLabel(l.password, { exact: true })).toHaveAttribute('pattern', /.+/);
        await page.getByLabel(l.email).fill(`${username}${attempt}@example.com`);
        await page.getByLabel(l.username).fill(username);
        await page.getByLabel(l.password, { exact: true }).fill('Secret@pass1');
        await page.getByLabel(l.confirmation).fill('Secret@pass1');
        await page.getByRole('button', { name: l.signupButton }).click();
        if (attempt === 1) await expect(page.getByText(l.created)).toBeVisible();
      }
      await expect(page.getByText(l.taken)).toBeVisible();

      // Spring Security sends a failed login back to /login?error.
      await page.goto('http://localhost:8090/auth/login');
      await page.getByLabel(l.username).fill('nobody');
      await page.getByLabel(l.password).fill('Wrong@pass1');
      await page.getByRole('button', { name: l.loginButton }).click();
      await expect(page).toHaveURL(new RegExp(`/auth/${l.path}/login\\?error`));
      await expect(page.getByText(l.wrongLogin)).toBeVisible();
    });
  });
}
