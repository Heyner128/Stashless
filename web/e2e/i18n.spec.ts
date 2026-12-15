import { expect, test } from '@playwright/test';

// The login pages and the messages from the backends follow the browser's language (Accept-Language),
// falling back to English for a language Stashless doesn't speak.
const languages = [
  {
    browser: 'es-ES', path: 'es',
    login: 'Inicia sesión en Stashless', loginButton: 'Iniciar sesión', signupLink: 'regístrate',
    signup: 'Crea una cuenta de Stashless', signupButton: 'Registrarse',
    email: 'Correo electrónico', username: 'Usuario', password: 'Contraseña', confirmation: 'Confirmar contraseña',
    usernameTooShort: 'El usuario debe tener al menos 4 caracteres.',
    wrongLogin: 'Usuario o contraseña incorrectos.',
  },
  {
    browser: 'fr-FR', path: 'fr',
    login: 'Connexion à Stashless', loginButton: 'Se connecter', signupLink: 'inscrivez-vous',
    signup: 'Créer un compte Stashless', signupButton: 'S’inscrire',
    email: 'E-mail', username: 'Nom d’utilisateur', password: 'Mot de passe', confirmation: 'Confirmer le mot de passe',
    usernameTooShort: 'Le nom d’utilisateur doit contenir au moins 4 caractères.',
    wrongLogin: 'Nom d’utilisateur ou mot de passe incorrect.',
  },
  {
    browser: 'de-DE', path: 'en',
    login: 'Login to Stashless', loginButton: 'Login', signupLink: 'sign up',
    signup: 'Create an Stashless account', signupButton: 'Signup',
    email: 'Email', username: 'Username', password: 'Password', confirmation: 'Password Confirmation',
    usernameTooShort: 'The username must have at least 4 characters.',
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

      // Rejected by the authorization server's Bean Validation, rendered in the page's language.
      await page.getByRole('link', { name: l.signupLink }).click();
      await expect(page).toHaveURL(new RegExp(`/auth/${l.path}/signup`));
      await expect(page.getByRole('heading', { name: l.signup })).toBeVisible();
      await page.getByLabel(l.email).fill(`short${Date.now()}@example.com`);
      await page.getByLabel(l.username).fill('ab');
      await page.getByLabel(l.password, { exact: true }).fill('Secret@pass1');
      await page.getByLabel(l.confirmation).fill('Secret@pass1');
      await page.getByRole('button', { name: l.signupButton }).click();
      await expect(page.getByText(l.usernameTooShort)).toBeVisible();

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
