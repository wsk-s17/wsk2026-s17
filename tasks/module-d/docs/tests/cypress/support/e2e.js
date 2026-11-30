import './commands';

// Каждый тест начинается без закладок, настроек и прогресса
beforeEach(() => {
  cy.clearLocalStorage();
});
