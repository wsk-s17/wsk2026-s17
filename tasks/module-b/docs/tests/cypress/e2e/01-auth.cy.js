import { ADMIN, newUser } from '../support/helpers';

describe('Registration and login', () => {
  it('registers a new user and logs them in automatically', () => {
    const user = newUser();

    cy.register(user);
    cy.visit('/profile');
    cy.location('pathname').should('eq', '/profile');
    cy.get('[data-cy="profile-email"]').should('have.value', user.email);
  });

  it('shows an error for an existing email and keeps entered values except password', () => {
    const user = newUser();
    const other = newUser();

    cy.register(user);
    cy.clearCookies();

    cy.visit('/register');
    cy.get('[data-cy="register-name"]').type(other.name);
    cy.get('[data-cy="register-phone"]').type(other.phone);
    cy.get('[data-cy="register-email"]').type(user.email);
    cy.get('[data-cy="register-password"]').type(other.password);
    cy.get('[data-cy="register-password-confirmation"]').type(other.password);
    cy.get('[data-cy="register-submit"]').click();

    cy.location('pathname').should('eq', '/register');
    cy.get('[data-cy="register-email-error"]').should('be.visible').and('not.be.empty');
    cy.get('[data-cy="register-name"]').should('have.value', other.name);
    cy.get('[data-cy="register-phone"]').should('have.value', other.phone);
    cy.get('[data-cy="register-email"]').should('have.value', user.email);
    cy.get('[data-cy="register-password"]').should('have.value', '');
  });

  it('checks required fields on the server', () => {
    cy.visit('/register');
    // Отключаем проверку браузера, чтобы проверить сервер
    cy.get('[data-cy="register-submit"]').closest('form').invoke('attr', 'novalidate', 'novalidate');
    cy.get('[data-cy="register-submit"]').click();

    cy.location('pathname').should('eq', '/register');
    cy.get('[data-cy="register-name-error"]').should('be.visible');
    cy.get('[data-cy="register-phone-error"]').should('be.visible');
    cy.get('[data-cy="register-email-error"]').should('be.visible');
    cy.get('[data-cy="register-password-error"]').should('be.visible');
  });

  it('checks password confirmation on the server', () => {
    const user = newUser();

    cy.visit('/register');
    cy.get('[data-cy="register-name"]').type(user.name);
    cy.get('[data-cy="register-phone"]').type(user.phone);
    cy.get('[data-cy="register-email"]').type(user.email);
    cy.get('[data-cy="register-password"]').type(user.password);
    cy.get('[data-cy="register-password-confirmation"]').type('another-password');
    cy.get('[data-cy="register-submit"]').click();

    cy.location('pathname').should('eq', '/register');
    cy.get('[data-cy="register-password-error"]').should('be.visible');
  });

  it('shows an error for a wrong password', () => {
    const user = newUser();

    cy.register(user);
    cy.clearCookies();

    cy.visit('/login');
    cy.get('[data-cy="login-email"]').type(user.email);
    cy.get('[data-cy="login-password"]').type('wrong-password');
    cy.get('[data-cy="login-submit"]').click();

    cy.location('pathname').should('eq', '/login');
    cy.get('[data-cy="login-error"]').should('be.visible').and('not.be.empty');
    cy.get('[data-cy="nav-logout"]').should('not.exist');
  });

  it('logs in as the preset administrator and logs out', () => {
    cy.visit('/login');
    cy.get('[data-cy="login-email"]').type(ADMIN.email);
    cy.get('[data-cy="login-password"]').type(ADMIN.password);
    cy.get('[data-cy="login-submit"]').click();

    cy.visit('/users');
    cy.get('[data-cy="user-row"]').should('have.length.at.least', 1);

    cy.get('[data-cy="nav-logout"]').click();
    cy.visit('/teams');
    cy.location('pathname').should('eq', '/login');
  });
});
