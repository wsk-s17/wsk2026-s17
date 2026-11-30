import { PNG, date, dateTime, newEvent, newUser, uid } from '../support/helpers';

// Админ открывает форму создания и отправляет её
function submitNewEvent(event) {
  cy.loginAsAdmin();
  cy.visit('/events/new');
  cy.get('[data-cy="event-form-submit"]').closest('form').invoke('attr', 'novalidate', 'novalidate');
  cy.fillEventForm(event);
  cy.get('[data-cy="event-form-submit"]').click();
}

describe('Events', () => {
  it('shows the create button only to the administrator', () => {
    cy.loginAsAdmin();
    cy.visit('/events');
    cy.get('[data-cy="event-create-link"]').should('exist');

    cy.register(newUser());
    cy.visit('/events');
    cy.get('[data-cy="event-create-link"]').should('not.exist');
  });

  it('checks required fields on the server', () => {
    cy.loginAsAdmin();
    cy.visit('/events/new');
    cy.get('[data-cy="event-form-submit"]').closest('form').invoke('attr', 'novalidate', 'novalidate');
    cy.get('[data-cy="event-form-submit"]').click();

    [
      'event-form-title',
      'event-form-description',
      'event-form-starts-at',
      'event-form-address',
      'event-form-max-participants',
      'event-form-registration-starts',
      'event-form-registration-ends',
    ].forEach((field) => {
      cy.get(`[data-cy="${field}-error"]`).should('be.visible');
    });
  });

  it('does not allow the registration to end before it starts', () => {
    const event = newEvent({ registrationStarts: date(10), registrationEnds: date(5) });

    submitNewEvent(event);
    cy.get('[data-cy="event-form-registration-ends-error"]').should('be.visible');
    cy.visit('/events');
    cy.contains('[data-cy="event-card"]', event.title).should('not.exist');
  });

  it('does not allow the registration to end after the event date', () => {
    const event = newEvent({ startsAt: dateTime(5), registrationEnds: date(10) });

    submitNewEvent(event);
    cy.get('[data-cy="event-form-registration-ends-error"]').should('be.visible');
    cy.visit('/events');
    cy.contains('[data-cy="event-card"]', event.title).should('not.exist');
  });

  it('requires a positive integer for max participants', () => {
    ['0', '-5', '2.5'].forEach((max) => {
      const event = newEvent({ max });

      submitNewEvent(event);
      cy.get('[data-cy="event-form-max-participants-error"]').should('be.visible');
    });
  });

  it('creates a draft event visible only to the administrator', () => {
    cy.createEvent().then((event) => {
      cy.visit(event.url);
      cy.get('[data-cy="event-status"]').should('have.attr', 'data-status', 'draft');

      cy.visit('/events');
      cy.contains('[data-cy="event-card"]', event.title).should('exist');

      cy.register(newUser());
      cy.visit('/events');
      cy.contains('[data-cy="event-card"]', event.title).should('not.exist');
      cy.request({ url: event.url, failOnStatusCode: false }).its('status').should('eq', 404);
    });
  });

  it('shows all event fields in the list and on the page', () => {
    cy.createOpenEvent({ max: 7 }).then((event) => {
      cy.register(newUser());
      cy.visit('/events');

      cy.contains('[data-cy="event-card"]', event.title).within(() => {
        cy.get('[data-cy="event-title"]').should('contain', event.title);
        cy.get('[data-cy="event-date"]').invoke('text').should('match', /\d/);
        cy.get('[data-cy="event-address"]').should('contain', event.address);
        cy.get('[data-cy="event-status"]').should('have.attr', 'data-status', 'open');
        cy.number('[data-cy="event-occupied"]').should('eq', 0);
        cy.number('[data-cy="event-free"]').should('eq', 7);
      });

      cy.visit(event.url);
      cy.get('[data-cy="event-title"]').should('contain', event.title);
      cy.get('[data-cy="event-description"]').should('contain', 'City cleanup.');
      cy.get('[data-cy="event-date"]').invoke('text').should('match', /\d/);
      cy.get('[data-cy="event-address"]').should('contain', event.address);
      cy.get('[data-cy="event-registration-period"]').invoke('text').should('match', /\d/);
      cy.get('[data-cy="event-status"]').should('have.attr', 'data-status', 'open');
      cy.number('[data-cy="event-occupied"]').should('eq', 0);
      cy.number('[data-cy="event-free"]').should('eq', 7);
    });
  });

  it('shows a placeholder image when no image is uploaded', () => {
    cy.createEvent().then((event) => {
      cy.visit(event.url);
      cy.get('[data-cy="event-image"]')
        .should('have.attr', 'src')
        .and('not.be.empty');
      cy.get('[data-cy="event-image"]').should(($image) => {
        expect($image[0].naturalWidth).to.be.greaterThan(0);
      });
    });
  });

  it('uploads an event image', () => {
    const event = newEvent();

    cy.createEvent().then((withoutImage) => {
      cy.visit(withoutImage.url);
      cy.get('[data-cy="event-image"]').invoke('attr', 'src').then((placeholderSrc) => {
        cy.visit('/events/new');
        cy.fillEventForm(event);
        cy.get('[data-cy="event-form-image"]').selectFile({
          contents: Cypress.Buffer.from(PNG, 'base64'),
          fileName: 'event.png',
          mimeType: 'image/png',
        });
        cy.get('[data-cy="event-form-submit"]').click();

        cy.visit('/events');
        cy.contains('[data-cy="event-card"]', event.title).find('[data-cy="event-link"]').click();
        cy.get('[data-cy="event-image"]').should('have.attr', 'src').and('not.eq', placeholderSrc);
        cy.get('[data-cy="event-image"]').should(($image) => {
          expect($image[0].naturalWidth).to.be.greaterThan(0);
        });
      });
    });
  });

  it('lets the administrator edit an event', () => {
    const newTitle = `Edited ${uid()}`;

    cy.createEvent().then((event) => {
      cy.visit(event.url);
      cy.get('[data-cy="event-edit-link"]').click();
      cy.location('pathname').should('eq', `${event.url}/edit`);
      cy.get('[data-cy="event-form-title"]').should('have.value', event.title);

      cy.get('[data-cy="event-form-title"]').clear().type(newTitle);
      cy.get('[data-cy="event-form-submit"]').click();

      cy.visit(event.url);
      cy.get('[data-cy="event-title"]').should('contain', newTitle);
    });
  });
});
