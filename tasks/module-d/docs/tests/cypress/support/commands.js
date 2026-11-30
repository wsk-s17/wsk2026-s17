import { book, el, positionPattern } from './helpers';

// Библиотека загружена
Cypress.Commands.add('openLibrary', () => {
  cy.visit('/');
  cy.get(el('chapter-card')).should('have.length', book.chapters.length);
});

// Открыть раздел через интерфейс: библиотека → глава → оглавление
Cypress.Commands.add('openSection', (chapterNumber, sectionNumber = 1) => {
  cy.openLibrary();
  cy.get(el('chapter-card')).eq(chapterNumber - 1).find(el('chapter-open')).click();
  cy.get(el('current-position')).invoke('text').should('match', positionPattern(chapterNumber, 1));

  if (sectionNumber > 1) {
    cy.get(el('toc-section')).eq(sectionNumber - 1).click();
    cy.get(el('current-position'))
      .invoke('text')
      .should('match', positionPattern(chapterNumber, sectionNumber));
  }
});

// Поиск из шапки с отправкой по Enter
Cypress.Commands.add('search', (term) => {
  cy.get(el('header-search-input')).clear().type(`${term}{enter}`);
});

Cypress.Commands.add('openSettings', () => {
  cy.get(el('settings-open')).click();
  cy.get(el('settings-panel')).should('be.visible');
});

Cypress.Commands.add('closeSettings', () => {
  cy.get(el('settings-close')).click();
  cy.get(el('settings-panel')).should('not.be.visible');
});

// Значение для input type="range" (работает с любым фреймворком)
Cypress.Commands.add('setRange', { prevSubject: 'element' }, (subject, value) => {
  const input = subject[0];
  const win = input.ownerDocument.defaultView;
  const setValue = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value').set;

  setValue.call(input, String(value));
  input.dispatchEvent(new win.Event('input', { bubbles: true }));
  input.dispatchEvent(new win.Event('change', { bubbles: true }));

  return subject;
});
