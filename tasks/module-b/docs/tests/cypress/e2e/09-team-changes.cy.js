import { newUser } from '../support/helpers';

describe('Team changes and event registrations', () => {
  it('adds an approved member to the open registration', () => {
    const applicant = newUser();

    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(2).then((team) => {
        cy.registerTeam(team, event);

        cy.register(applicant);
        cy.visit(team.url);
        cy.get('[data-cy="team-apply"]').click();

        cy.loginAs(team.captain);
        cy.visit(team.url);
        cy.contains('[data-cy="join-request"]', applicant.name).find('[data-cy="join-request-approve"]').click();

        cy.visit(event.url);
        cy.number('[data-cy="event-occupied"]').should('eq', 3);
        cy.contains('[data-cy="event-team"]', team.name).within(() => {
          cy.number('[data-cy="event-team-count"]').should('eq', 3);
        });
      });
    });
  });

  it('blocks joining by invite when the event limit is reached', () => {
    const newcomer = newUser();

    cy.createOpenEvent({ max: 2 }).then((event) => {
      cy.createTeamWithMembers(2).then((team) => {
        cy.registerTeam(team, event);

        cy.register(newcomer);
        cy.acceptInvite(team.invitePath);
        cy.get('[data-cy="alert-error"]').should('be.visible');

        cy.visit('/profile');
        cy.get('[data-cy="profile-team"]').should('not.exist');
        cy.visit(event.url);
        cy.number('[data-cy="event-occupied"]').should('eq', 2);
      });
    });
  });

  it('blocks approving a request when the event limit is reached', () => {
    const applicant = newUser();

    cy.createOpenEvent({ max: 1 }).then((event) => {
      cy.createTeamWithMembers(1).then((team) => {
        cy.registerTeam(team, event);

        cy.register(applicant);
        cy.visit(team.url);
        cy.get('[data-cy="team-apply"]').click();

        cy.loginAs(team.captain);
        cy.visit(team.url);
        cy.contains('[data-cy="join-request"]', applicant.name).find('[data-cy="join-request-approve"]').click();
        cy.get('[data-cy="alert-error"]').should('be.visible');

        cy.visit(team.url);
        cy.contains('[data-cy="team-member"]', applicant.name).should('not.exist');
        cy.visit(event.url);
        cy.number('[data-cy="event-occupied"]').should('eq', 1);
      });
    });
  });

  it('frees a seat when a member leaves during open registration', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(3).then((team) => {
        cy.registerTeam(team, event);
        cy.number('[data-cy="event-occupied"]').should('eq', 3);

        cy.loginAs(team.members[0]);
        cy.visit(team.url);
        cy.get('[data-cy="team-leave"]').click();

        cy.visit(event.url);
        cy.number('[data-cy="event-occupied"]').should('eq', 2);
      });
    });
  });

  it('frees a seat when the captain removes a member during open registration', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(3).then((team) => {
        cy.registerTeam(team, event);

        cy.visit(team.url);
        cy.contains('[data-cy="team-member"]', team.members[0].name).find('[data-cy="team-member-remove"]').click();

        cy.visit(event.url);
        cy.number('[data-cy="event-occupied"]').should('eq', 2);
      });
    });
  });

  it('blocks leaving and removing members when registration is closed', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(3).then((team) => {
        cy.registerTeam(team, event);
        cy.setStatus(event, 'closed');

        cy.loginAs(team.members[0]);
        cy.visit(team.url);
        cy.get('[data-cy="team-leave"]').click();
        cy.get('[data-cy="alert-error"]').should('be.visible');

        cy.loginAs(team.captain);
        cy.visit(team.url);
        cy.contains('[data-cy="team-member"]', team.members[1].name).find('[data-cy="team-member-remove"]').click();
        cy.get('[data-cy="alert-error"]').should('be.visible');

        cy.visit(team.url);
        cy.get('[data-cy="team-member"]').should('have.length', 3);
        cy.visit(event.url);
        cy.number('[data-cy="event-occupied"]').should('eq', 3);
      });
    });
  });
});
