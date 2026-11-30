import { newUser, pastEvent } from '../support/helpers';

describe('Event statuses', () => {
  it('goes draft → open → closed → completed after the event date', () => {
    cy.createEvent(pastEvent()).then((event) => {
      cy.setStatus(event, 'open');

      cy.register(newUser());
      cy.visit('/events');
      cy.contains('[data-cy="event-card"]', event.title).find('[data-cy="event-status"]').should('have.attr', 'data-status', 'open');

      cy.setStatus(event, 'closed');
      cy.setStatus(event, 'completed');
    });
  });

  it('does not complete an event before its date', () => {
    cy.createOpenEvent().then((event) => {
      cy.setStatus(event, 'closed');

      cy.visit(event.url);
      cy.get('[data-cy="status-completed"]').click();
      cy.get('[data-cy="alert-error"]').should('be.visible');

      cy.visit(event.url);
      cy.get('[data-cy="event-status"]').should('have.attr', 'data-status', 'closed');
    });
  });

  it('requires a reason to cancel and shows it to users', () => {
    cy.createOpenEvent().then((event) => {
      cy.loginAsAdmin();
      cy.visit(event.url);
      cy.get('[data-cy="status-cancelled"]').closest('form').invoke('attr', 'novalidate', 'novalidate');
      cy.get('[data-cy="status-cancelled"]').click();

      cy.get('[data-cy="alert-error"], [data-cy="event-cancel-reason-input-error"]').should('be.visible');
      cy.visit(event.url);
      cy.get('[data-cy="event-status"]').should('have.attr', 'data-status', 'open');

      cy.setStatus(event, 'cancelled', 'Storm warning');

      cy.register(newUser());
      cy.visit(event.url);
      cy.get('[data-cy="event-status"]').should('have.attr', 'data-status', 'cancelled');
      cy.get('[data-cy="event-cancel-reason"]').should('contain', 'Storm warning');
    });
  });

  it('can cancel a draft event', () => {
    cy.createEvent().then((event) => {
      cy.setStatus(event, 'cancelled', 'Not needed');
    });
  });

  it('blocks forbidden transitions on the server', () => {
    cy.createEvent().then((event) => {
      cy.loginAsAdmin();
      cy.visit(event.url);

      cy.captureForm('[data-cy="status-open"]').then((openForm) => {
        // draft → open разрешён, повторная отправка формы работает
        cy.replayForm(openForm);
        cy.visit(event.url);
        cy.get('[data-cy="event-status"]').should('have.attr', 'data-status', 'open');

        // open → open
        cy.replayForm(openForm);
        cy.visit(event.url);
        cy.get('[data-cy="event-status"]').should('have.attr', 'data-status', 'open');

        cy.captureForm('[data-cy="status-closed"]').then((closeForm) => {
          cy.setStatus(event, 'cancelled', 'Cancelled for test');

          // cancelled → open / closed
          cy.replayForm(openForm);
          cy.replayForm(closeForm);
          cy.visit(event.url);
          cy.get('[data-cy="event-status"]').should('have.attr', 'data-status', 'cancelled');
          cy.get('[data-cy^="status-"]').should('not.exist');
        });
      });
    });
  });

  it('returns 403 when a user changes the status', () => {
    cy.createEvent().then((event) => {
      cy.visit(event.url);

      cy.captureForm('[data-cy="status-open"]').then((openForm) => {
        cy.register(newUser());
        cy.replayForm(openForm).its('status').should('eq', 403);

        cy.loginAsAdmin();
        cy.visit(event.url);
        cy.get('[data-cy="event-status"]').should('have.attr', 'data-status', 'draft');
      });
    });
  });
});
