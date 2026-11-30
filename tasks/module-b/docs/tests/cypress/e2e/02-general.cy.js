import { newUser, uid } from '../support/helpers';

describe('General rules and access', () => {
  it('redirects a guest to the login page', () => {
    ['/events', '/events/new', '/teams', '/teams/new', '/profile', '/users'].forEach((path) => {
      cy.clearCookies();
      cy.visit(path);
      cy.location('pathname').should('eq', '/login');
    });
  });

  it('returns 403 to a user on administrator pages', () => {
    cy.createEvent().then((event) => {
      cy.register(newUser());

      ['/users', '/events/new', `${event.url}/edit`].forEach((path) => {
        cy.request({ url: path, failOnStatusCode: false }).its('status').should('eq', 403);
      });
    });
  });

  it('returns 404 for records that do not exist', () => {
    cy.register(newUser());

    ['/events/999999999', '/teams/999999999', `/invite/not-existing-${uid()}`].forEach((path) => {
      cy.request({ url: path, failOnStatusCode: false }).its('status').should('eq', 404);
    });
  });

  it('renders the main content on the server', () => {
    const user = newUser();

    cy.createOpenEvent().then((event) => {
      cy.register(user);
      cy.createTeam(user).then((team) => {
        cy.request('/events').its('body').should('contain', event.title);
        cy.request(event.url).its('body').should('contain', event.title).and('contain', event.address);
        cy.request('/teams').its('body').should('contain', team.name);
        cy.request(team.url).its('body').should('contain', team.name).and('contain', user.name);
      });
    });
  });

  it('gives every page a meaningful title', () => {
    const user = newUser();

    cy.visit('/login');
    cy.title().should('not.be.empty');
    cy.visit('/register');
    cy.title().should('not.be.empty');

    cy.createOpenEvent().then((event) => {
      cy.register(user);
      cy.createTeam(user).then((team) => {
        ['/events', '/teams', '/teams/new', '/profile'].forEach((path) => {
          cy.visit(path);
          cy.title().should('not.be.empty');
        });

        cy.visit(event.url);
        cy.title().should('contain', event.title);
        cy.visit(team.url);
        cy.title().should('contain', team.name);
      });
    });
  });

  it('has a mobile-friendly layout without horizontal scroll', () => {
    cy.viewport(375, 667);

    cy.createOpenEvent().then((event) => {
      cy.register(newUser());

      ['/events', event.url, '/teams', '/teams/new', '/profile'].forEach((path) => {
        cy.visit(path);
        cy.document().then((document) => {
          expect(document.documentElement.scrollWidth).to.be.at.most(document.documentElement.clientWidth + 1);
        });
      });
    });
  });

  it('protects forms with a CSRF token', () => {
    const user = newUser();

    cy.register(user);
    cy.visit('/profile');
    cy.get('[data-cy="profile-form"] input[type="hidden"]').should('exist');

    // Запрос без скрытых полей (без токена) не должен менять данные
    cy.get('[data-cy="profile-form"]').then(($form) => {
      cy.request({
        method: 'POST',
        url: $form[0].action,
        form: true,
        body: { name: 'Hacked name', phone: user.phone, email: user.email },
        failOnStatusCode: false,
      });
    });

    cy.visit('/profile');
    cy.get('[data-cy="profile-name"]').should('have.value', user.name);
  });

  it('escapes user input (XSS)', () => {
    const user = newUser();
    const name = `<b>Bold ${uid()}</b>`;

    cy.register(user);
    cy.visit('/teams/new');
    cy.get('[data-cy="team-form-name"]').type(name);
    cy.get('[data-cy="team-form-description"]').type('<script>window.hacked = true</script>');
    cy.get('[data-cy="team-form-submit"]').click();

    cy.visit('/teams');
    cy.contains('[data-cy="team-row"]', name).find('[data-cy="team-name"]').click();
    cy.get('[data-cy="team-title"]').should('contain.text', name);
    cy.get('[data-cy="team-title"] b').should('not.exist');
    cy.window().its('hacked').should('be.undefined');
  });
});
