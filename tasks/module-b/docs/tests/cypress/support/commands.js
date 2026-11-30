import { ADMIN, newEvent, newUser, uid } from './helpers';

const el = (name) => `[data-cy="${name}"]`;

// Регистрация нового пользователя через UI (после неё он уже вошёл)
Cypress.Commands.add('register', (user) => {
  cy.clearCookies();
  cy.visit('/register');
  cy.get(el('register-name')).type(user.name);
  cy.get(el('register-phone')).type(user.phone);
  cy.get(el('register-email')).type(user.email);
  cy.get(el('register-password')).type(user.password);
  cy.get(el('register-password-confirmation')).type(user.password);
  cy.get(el('register-submit')).click();
  cy.get(el('nav-logout')).should('exist');
});

// Вход через UI, сессия кэшируется по email
Cypress.Commands.add('loginAs', (user) => {
  cy.session(user.email, () => {
    cy.visit('/login');
    cy.get(el('login-email')).type(user.email);
    cy.get(el('login-password')).type(user.password);
    cy.get(el('login-submit')).click();
    cy.get(el('nav-logout')).should('exist');
  });
});

Cypress.Commands.add('loginAsAdmin', () => {
  cy.loginAs(ADMIN);
});

// Заполнение формы мероприятия
Cypress.Commands.add('fillEventForm', (event) => {
  cy.get(el('event-form-title')).clear().type(event.title);
  cy.get(el('event-form-description')).clear().type(event.description);
  cy.get(el('event-form-starts-at')).clear().type(event.startsAt);
  cy.get(el('event-form-address')).clear().type(event.address);
  cy.get(el('event-form-max-participants')).clear().type(String(event.max));
  cy.get(el('event-form-registration-starts')).clear().type(event.registrationStarts);
  cy.get(el('event-form-registration-ends')).clear().type(event.registrationEnds);
});

// Админ создаёт мероприятие, возвращает его с url
Cypress.Commands.add('createEvent', (overrides = {}) => {
  const event = newEvent(overrides);

  cy.loginAsAdmin();
  cy.visit('/events/new');
  cy.fillEventForm(event);
  cy.get(el('event-form-submit')).click();

  cy.visit('/events');
  cy.contains(el('event-card'), event.title).find(el('event-link')).click();
  cy.location('pathname').should('match', /^\/events\/[^/]+$/);

  return cy.location('pathname').then((pathname) => ({ ...event, url: pathname }));
});

// Админ меняет статус кнопкой на странице мероприятия
Cypress.Commands.add('setStatus', (event, status, reason = 'Bad weather') => {
  cy.loginAsAdmin();
  cy.visit(event.url);

  if (status === 'cancelled') {
    cy.get(el('event-cancel-reason-input')).type(reason);
  }

  cy.get(el(`status-${status}`)).click();
  cy.visit(event.url);
  cy.get(el('event-status')).should('have.attr', 'data-status', status);
});

// Мероприятие со статусом "Регистрация открыта"
Cypress.Commands.add('createOpenEvent', (overrides = {}) => {
  return cy.createEvent(overrides).then((event) => {
    cy.setStatus(event, 'open');
    return cy.wrap(event);
  });
});

// Капитан создаёт команду, возвращает её с url
Cypress.Commands.add('createTeam', (captain, name = `Team ${uid()}`) => {
  cy.loginAs(captain);
  cy.visit('/teams/new');
  cy.get(el('team-form-name')).type(name);
  cy.get(el('team-form-description')).type('We clean the city together.');
  cy.get(el('team-form-submit')).click();

  cy.visit('/teams');
  cy.contains(el('team-row'), name).find(el('team-name')).click();
  cy.location('pathname').should('match', /^\/teams\/[^/]+$/);

  return cy.location('pathname').then((pathname) => ({ name, url: pathname }));
});

// Капитан создаёт ссылку-приглашение, возвращает её путь
Cypress.Commands.add('createInvite', (captain, team) => {
  cy.loginAs(captain);
  cy.visit(team.url);
  cy.get(el('invite-create')).click();
  cy.visit(team.url);

  return cy.get(el('invite-link')).last().then(($link) => {
    const link = $link.attr('href') || $link.val() || $link.text();
    return new URL(link.trim(), Cypress.config('baseUrl')).pathname;
  });
});

// Пользователь принимает приглашение (должен быть уже залогинен)
Cypress.Commands.add('acceptInvite', (invitePath) => {
  cy.visit(invitePath);
  cy.get(el('invite-accept')).click();
});

// Команда из count человек: капитан + участники через приглашение
Cypress.Commands.add('createTeamWithMembers', (count) => {
  const captain = newUser();
  const members = [];

  cy.register(captain);

  return cy.createTeam(captain).then((team) => {
    if (count > 1) {
      cy.createInvite(captain, team).then((invitePath) => {
        team.invitePath = invitePath;

        for (let index = 1; index < count; index += 1) {
          const member = newUser();
          members.push(member);
          cy.register(member);
          cy.acceptInvite(invitePath);
        }
      });
    }

    return cy.wrap(null).then(() => ({ ...team, captain, members }));
  });
});

// Капитан регистрирует команду на мероприятие кнопкой
Cypress.Commands.add('registerTeam', (team, event) => {
  cy.loginAs(team.captain);
  cy.visit(event.url);
  cy.get(el('event-register')).click();
  cy.visit(event.url);
  cy.contains(el('event-team'), team.name).should('exist');
});

// Запоминает форму кнопки (action + поля), чтобы отправить её позже в обход интерфейса
Cypress.Commands.add('captureForm', (selector) => {
  return cy.get(selector).first().then(($button) => {
    const button = $button[0];
    const form = button.form || button.closest('form');
    const FormDataClass = button.ownerDocument.defaultView.FormData;

    let data;
    try {
      data = new FormDataClass(form, button);
    } catch (error) {
      data = new FormDataClass(form);
    }

    const body = {};
    for (const [key, value] of data.entries()) {
      if (typeof value === 'string') {
        body[key] = value;
      }
    }

    return {
      action: form.action,
      method: (form.getAttribute('method') || 'GET').toUpperCase(),
      body,
    };
  });
});

// Повторная отправка запомненной формы от текущего пользователя.
// Скрытые поля (CSRF-токен) берутся из формы профиля текущего пользователя.
Cypress.Commands.add('replayForm', (captured) => {
  cy.visit('/profile');

  return cy.get(el('profile-form')).then(($form) => {
    const body = { ...captured.body };

    $form.find('input[type="hidden"]').each((index, input) => {
      if (input.name) {
        body[input.name] = input.value;
      }
    });

    return cy.request({
      method: captured.method,
      url: captured.action,
      form: true,
      body,
      failOnStatusCode: false,
    });
  });
});

// Число из текста элемента
Cypress.Commands.add('number', { prevSubject: 'optional' }, (subject, selector) => {
  const target = subject ? cy.wrap(subject).find(selector) : cy.get(selector);

  return target.first().invoke('text').then((text) => parseInt(text.replace(/[^0-9]/g, ''), 10));
});
