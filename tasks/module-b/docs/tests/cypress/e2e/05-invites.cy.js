import { newUser } from '../support/helpers';

describe('Invite links', () => {
  it('uses a hard-to-guess token', () => {
    cy.createTeamWithMembers(2).then((team) => {
      const token = team.invitePath.split('/').pop();

      expect(team.invitePath).to.match(/^\/invite\/[^/]+$/);
      expect(token.length).to.be.at.least(16);
    });
  });

  it('lets a guest register via the link, come back and join', () => {
    const guest = newUser();

    cy.createTeamWithMembers(2).then((team) => {
      cy.clearCookies();
      cy.visit(team.invitePath);
      cy.get('[data-cy="invite-team-name"]').should('contain', team.name);
      cy.get('[data-cy="invite-register"]').click();

      cy.get('[data-cy="register-name"]').type(guest.name);
      cy.get('[data-cy="register-phone"]').type(guest.phone);
      cy.get('[data-cy="register-email"]').type(guest.email);
      cy.get('[data-cy="register-password"]').type(guest.password);
      cy.get('[data-cy="register-password-confirmation"]').type(guest.password);
      cy.get('[data-cy="register-submit"]').click();

      cy.location('pathname').should('eq', team.invitePath);
      cy.get('[data-cy="invite-accept"]').click();

      cy.visit('/profile');
      cy.get('[data-cy="profile-team"]').should('contain', team.name);
    });
  });

  it('lets an existing user log in via the link and join', () => {
    const user = newUser();

    cy.register(user);
    cy.createTeamWithMembers(2).then((team) => {
      cy.clearCookies();
      cy.visit(team.invitePath);
      cy.get('[data-cy="invite-login"]').click();

      cy.get('[data-cy="login-email"]').type(user.email);
      cy.get('[data-cy="login-password"]').type(user.password);
      cy.get('[data-cy="login-submit"]').click();

      cy.location('pathname').should('eq', team.invitePath);
      cy.get('[data-cy="invite-accept"]').click();

      cy.visit(team.url);
      cy.contains('[data-cy="team-member"]', user.name).should('exist');
    });
  });

  it('does not allow a team member to accept an invite to another team', () => {
    cy.createTeamWithMembers(2).then((teamA) => {
      const member = teamA.members[0];

      cy.createTeamWithMembers(2).then((teamB) => {
        cy.loginAs(member);
        cy.visit(teamB.invitePath);

        cy.get('body').then(($body) => {
          if ($body.find('[data-cy="invite-accept"]').length) {
            cy.get('[data-cy="invite-accept"]').click();
            cy.get('[data-cy="alert-error"]').should('be.visible');
          }
        });

        cy.visit('/profile');
        cy.get('[data-cy="profile-team"]').should('contain', teamA.name);
      });
    });
  });
});
