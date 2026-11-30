describe('Team registration for events', () => {
  it('registers a team and counts seats by people, not by teams', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(3).then((team) => {
        cy.registerTeam(team, event);

        cy.contains('[data-cy="event-team"]', team.name).within(() => {
          cy.number('[data-cy="event-team-count"]').should('eq', 3);
        });
        cy.number('[data-cy="event-occupied"]').should('eq', 3);
        cy.number('[data-cy="event-free"]').should('eq', 7);
      });
    });
  });

  it('sums seats of all teams and refuses when the event is full', () => {
    cy.createOpenEvent({ max: 5 }).then((event) => {
      cy.createTeamWithMembers(2).then((teamA) => {
        cy.createTeamWithMembers(3).then((teamB) => {
          cy.createTeamWithMembers(1).then((teamC) => {
            cy.registerTeam(teamA, event);
            cy.registerTeam(teamB, event);
            cy.number('[data-cy="event-occupied"]').should('eq', 5);
            cy.number('[data-cy="event-free"]').should('eq', 0);

            cy.loginAs(teamC.captain);
            cy.visit(event.url);
            cy.get('body').then(($body) => {
              if ($body.find('[data-cy="event-register"]').length) {
                cy.get('[data-cy="event-register"]').click();
                cy.get('[data-cy="alert-error"]').should('be.visible');
              }
            });
            cy.visit(event.url);
            cy.contains('[data-cy="event-team"]', teamC.name).should('not.exist');
            cy.number('[data-cy="event-occupied"]').should('eq', 5);
          });
        });
      });
    });
  });

  it('refuses a team that is bigger than the free seats', () => {
    cy.createOpenEvent({ max: 2 }).then((event) => {
      cy.createTeamWithMembers(3).then((team) => {
        cy.loginAs(team.captain);
        cy.visit(event.url);
        cy.get('[data-cy="event-register"]').click();
        cy.get('[data-cy="alert-error"]').should('be.visible');

        cy.visit(event.url);
        cy.contains('[data-cy="event-team"]', team.name).should('not.exist');
        cy.number('[data-cy="event-occupied"]').should('eq', 0);
      });
    });
  });

  it('does not register the same team twice', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(2).then((team) => {
        cy.loginAs(team.captain);
        cy.visit(event.url);

        cy.captureForm('[data-cy="event-register"]').then((registerForm) => {
          // Первая отправка проходит, вторая не должна создать дубль
          cy.replayForm(registerForm);
          cy.replayForm(registerForm);

          cy.visit(event.url);
          cy.get('[data-cy="event-team"]').filter(`:contains("${team.name}")`).should('have.length', 1);
          cy.number('[data-cy="event-occupied"]').should('eq', 2);
        });
      });
    });
  });

  it('lets only the captain register the team', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(2).then((team) => {
        cy.loginAs(team.captain);
        cy.visit(event.url);

        cy.captureForm('[data-cy="event-register"]').then((registerForm) => {
          cy.loginAs(team.members[0]);
          cy.visit(event.url);
          cy.get('[data-cy="event-register"]').should('not.exist');

          cy.replayForm(registerForm);
          cy.visit(event.url);
          cy.contains('[data-cy="event-team"]', team.name).should('not.exist');
        });
      });
    });
  });

  it('lets the captain cancel the registration while it is open', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(2).then((team) => {
        cy.registerTeam(team, event);
        cy.get('[data-cy="event-unregister"]').click();

        cy.visit(event.url);
        cy.contains('[data-cy="event-team"]', team.name).should('not.exist');
        cy.number('[data-cy="event-occupied"]').should('eq', 0);
      });
    });
  });

  it('blocks new registrations and cancellations when registration is closed', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(2).then((registered) => {
        cy.createTeamWithMembers(1).then((late) => {
          cy.registerTeam(registered, event);
          cy.captureForm('[data-cy="event-unregister"]').then((unregisterForm) => {
            cy.loginAs(late.captain);
            cy.visit(event.url);

            cy.captureForm('[data-cy="event-register"]').then((registerForm) => {
              cy.setStatus(event, 'closed');

              cy.loginAs(registered.captain);
              cy.replayForm(unregisterForm);
              cy.loginAs(late.captain);
              cy.replayForm(registerForm);

              cy.visit(event.url);
              cy.contains('[data-cy="event-team"]', registered.name).should('exist');
              cy.contains('[data-cy="event-team"]', late.name).should('not.exist');
              cy.number('[data-cy="event-occupied"]').should('eq', 2);
            });
          });
        });
      });
    });
  });

  it('blocks registrations for a cancelled event', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(1).then((team) => {
        cy.loginAs(team.captain);
        cy.visit(event.url);

        cy.captureForm('[data-cy="event-register"]').then((registerForm) => {
          cy.setStatus(event, 'cancelled', 'Flood');

          cy.loginAs(team.captain);
          cy.replayForm(registerForm);
          cy.visit(event.url);
          cy.contains('[data-cy="event-team"]', team.name).should('not.exist');
        });
      });
    });
  });

  it('lets the administrator remove a team and a participant when registration is closed', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(2).then((teamA) => {
        cy.createTeamWithMembers(2).then((teamB) => {
          cy.registerTeam(teamA, event);
          cy.registerTeam(teamB, event);
          cy.setStatus(event, 'closed');

          cy.loginAsAdmin();
          cy.visit(event.url);
          cy.contains('[data-cy="registration"]', teamA.name).find('[data-cy="registration-remove"]').click();

          cy.visit(event.url);
          cy.contains('[data-cy="registration"]', teamB.name)
            .contains('[data-cy="participant"]', teamB.members[0].name)
            .find('[data-cy="participant-remove"]')
            .click();

          cy.visit(event.url);
          cy.contains('[data-cy="event-team"]', teamA.name).should('not.exist');
          cy.contains('[data-cy="event-team"]', teamB.name).within(() => {
            cy.number('[data-cy="event-team-count"]').should('eq', 1);
          });
          cy.number('[data-cy="event-occupied"]').should('eq', 1);
        });
      });
    });
  });

  it('shows the administrator the registrations of a team', () => {
    cy.createOpenEvent({ max: 10 }).then((event) => {
      cy.createTeamWithMembers(1).then((team) => {
        cy.registerTeam(team, event);

        cy.loginAsAdmin();
        cy.visit(team.url);
        cy.contains('[data-cy="team-registration"]', event.title).should('exist');
      });
    });
  });
});
