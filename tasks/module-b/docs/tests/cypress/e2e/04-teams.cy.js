import { newUser, uid } from '../support/helpers';

// Пользователь подаёт заявку в команду
function apply(user, team) {
  cy.loginAs(user);
  cy.visit(team.url);
  cy.get('[data-cy="team-apply"]').click();
}

describe('Teams', () => {
  it('creates a team: the creator is the captain and a member', () => {
    const captain = newUser();

    cy.register(captain);
    cy.createTeam(captain).then((team) => {
      cy.visit(team.url);
      cy.get('[data-cy="team-title"]').should('contain', team.name);
      cy.get('[data-cy="team-description"]').should('contain', 'We clean the city together.');
      cy.get('[data-cy="team-captain"]').should('contain', captain.name);
      cy.get('[data-cy="team-member"]').should('have.length', 1).and('contain', captain.name);

      cy.visit('/teams');
      cy.contains('[data-cy="team-row"]', team.name).within(() => {
        cy.get('[data-cy="team-captain"]').should('contain', captain.name);
        cy.get('[data-cy="team-members-count"]').invoke('text').should('match', /^\s*1\s*$/);
      });
    });
  });

  it('requires a unique team name', () => {
    const first = newUser();
    const second = newUser();

    cy.register(first);
    cy.createTeam(first).then((team) => {
      cy.register(second);
      cy.visit('/teams/new');
      cy.get('[data-cy="team-form-name"]').type(team.name);
      cy.get('[data-cy="team-form-description"]').type('Same name');
      cy.get('[data-cy="team-form-submit"]').click();

      cy.get('[data-cy="team-form-name-error"]').should('be.visible');
      cy.visit('/profile');
      cy.get('[data-cy="profile-team"]').should('not.exist');
    });
  });

  it('does not allow a team member to create another team', () => {
    const captain = newUser();
    const name = `Team ${uid()}`;

    cy.register(captain);
    cy.createTeam(captain).then(() => {
      cy.visit('/teams/new');
      cy.get('[data-cy="team-form-name"]').type(name);
      cy.get('[data-cy="team-form-description"]').type('Second team');
      cy.get('[data-cy="team-form-submit"]').click();

      cy.get('[data-cy="alert-error"]').should('be.visible');
      cy.visit('/teams');
      cy.contains('[data-cy="team-row"]', name).should('not.exist');
    });
  });

  it('approves a join request without giving captain rights', () => {
    const applicant = newUser();

    cy.createTeamWithMembers(1).then((team) => {
      cy.register(applicant);
      apply(applicant, team);

      cy.loginAs(team.captain);
      cy.visit(team.url);
      cy.contains('[data-cy="join-request"]', applicant.name).find('[data-cy="join-request-approve"]').click();
      cy.visit(team.url);
      cy.contains('[data-cy="team-member"]', applicant.name).should('exist');
      cy.contains('[data-cy="join-request"]', applicant.name).should('not.exist');

      // Новый участник не получает прав капитана
      cy.loginAs(applicant);
      cy.visit(team.url);
      cy.get('[data-cy="invite-create"]').should('not.exist');
      cy.get('[data-cy="team-member-remove"]').should('not.exist');
      cy.get('[data-cy="join-request"]').should('not.exist');

      cy.visit('/teams');
      cy.contains('[data-cy="team-row"]', team.name).find('[data-cy="team-members-count"]').invoke('text').should('match', /^\s*2\s*$/);
    });
  });

  it('does not allow a second request while the first is pending', () => {
    const applicant = newUser();

    cy.createTeamWithMembers(1).then((team) => {
      cy.register(applicant);
      cy.visit(team.url);
      cy.captureForm('[data-cy="team-apply"]').then((applyForm) => {
        // Первая отправка проходит, вторая не должна создать дубль
        cy.replayForm(applyForm);
        cy.replayForm(applyForm);

        cy.loginAs(team.captain);
        cy.visit(team.url);
        cy.get('[data-cy="join-request"]').filter(`:contains("${applicant.name}")`).should('have.length', 1);
      });
    });
  });

  it('rejects a join request', () => {
    const applicant = newUser();

    cy.createTeamWithMembers(1).then((team) => {
      cy.register(applicant);
      apply(applicant, team);

      cy.loginAs(team.captain);
      cy.visit(team.url);
      cy.contains('[data-cy="join-request"]', applicant.name).find('[data-cy="join-request-reject"]').click();
      cy.visit(team.url);
      cy.contains('[data-cy="join-request"]', applicant.name).should('not.exist');
      cy.contains('[data-cy="team-member"]', applicant.name).should('not.exist');
    });
  });

  it('lets the captain remove a member', () => {
    cy.createTeamWithMembers(2).then((team) => {
      const member = team.members[0];

      cy.loginAs(team.captain);
      cy.visit(team.url);
      cy.contains('[data-cy="team-member"]', member.name).find('[data-cy="team-member-remove"]').click();
      cy.visit(team.url);
      cy.contains('[data-cy="team-member"]', member.name).should('not.exist');
    });
  });

  it('lets a member leave the team', () => {
    cy.createTeamWithMembers(2).then((team) => {
      const member = team.members[0];

      cy.loginAs(member);
      cy.visit(team.url);
      cy.get('[data-cy="team-leave"]').click();

      cy.visit('/profile');
      cy.get('[data-cy="profile-team"]').should('not.exist');
      cy.visit(team.url);
      cy.contains('[data-cy="team-member"]', member.name).should('not.exist');
    });
  });

  it('does not allow a team member to apply to another team', () => {
    cy.createTeamWithMembers(2).then((teamA) => {
      const member = teamA.members[0];

      cy.createTeamWithMembers(1).then((teamB) => {
        cy.loginAs(member);
        cy.visit(teamB.url);

        // Кнопки может не быть, а если она есть — сервер должен отказать
        cy.get('body').then(($body) => {
          if ($body.find('[data-cy="team-apply"]').length) {
            cy.get('[data-cy="team-apply"]').click();
            cy.get('[data-cy="alert-error"]').should('be.visible');
          }
        });

        cy.loginAs(teamB.captain);
        cy.visit(teamB.url);
        cy.contains('[data-cy="join-request"]', member.name).should('not.exist');
      });
    });
  });

  it('returns 403 when a captain manages another team', () => {
    cy.createTeamWithMembers(2).then((teamA) => {
      const member = teamA.members[0];

      cy.loginAs(teamA.captain);
      cy.visit(teamA.url);
      cy.captureForm('[data-cy="team-member-remove"]').then((removeForm) => {
        cy.createTeamWithMembers(1).then((teamB) => {
          cy.loginAs(teamB.captain);
          cy.replayForm(removeForm).its('status').should('eq', 403);

          cy.visit(teamA.url);
          cy.contains('[data-cy="team-member"]', member.name).should('exist');
        });
      });
    });
  });
});
