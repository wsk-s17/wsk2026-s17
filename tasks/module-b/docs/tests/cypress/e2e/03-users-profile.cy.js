import { newUser, uid } from '../support/helpers';

describe('Users list and profile', () => {
  it('shows the administrator all users with team and captain mark', () => {
    cy.createTeamWithMembers(2).then((team) => {
      const member = team.members[0];

      cy.loginAsAdmin();
      cy.visit('/users');

      cy.contains('[data-cy="user-row"]', team.captain.email).within(() => {
        cy.get('[data-cy="user-name"]').should('contain', team.captain.name);
        cy.get('[data-cy="user-phone"]').should('contain', team.captain.phone);
        cy.get('[data-cy="user-email"]').should('contain', team.captain.email);
        cy.get('[data-cy="user-team"]').should('contain', team.name);
        cy.get('[data-cy="user-captain"]').should('exist');
        cy.get('[data-cy="user-created-at"]').invoke('text').should('match', /\d/);
      });

      cy.contains('[data-cy="user-row"]', member.email).within(() => {
        cy.get('[data-cy="user-team"]').should('contain', team.name);
        cy.get('[data-cy="user-captain"]').should('not.exist');
      });
    });
  });

  it('shows and edits own profile', () => {
    const user = newUser();
    const newName = `Renamed ${uid()}`;

    cy.register(user);
    cy.visit('/profile');
    cy.get('[data-cy="profile-name"]').should('have.value', user.name);
    cy.get('[data-cy="profile-phone"]').should('have.value', user.phone);
    cy.get('[data-cy="profile-email"]').should('have.value', user.email);

    cy.get('[data-cy="profile-name"]').clear().type(newName);
    cy.get('[data-cy="profile-submit"]').click();

    cy.visit('/profile');
    cy.get('[data-cy="profile-name"]').should('have.value', newName);
  });

  it('shows the team of the user and the events of the team', () => {
    cy.createOpenEvent().then((event) => {
      cy.createTeamWithMembers(2).then((team) => {
        cy.registerTeam(team, event);

        cy.loginAs(team.members[0]);
        cy.visit('/profile');
        cy.get('[data-cy="profile-team"]').should('contain', team.name);
        cy.contains('[data-cy="profile-event"]', event.title).should('exist');
      });
    });
  });
});
