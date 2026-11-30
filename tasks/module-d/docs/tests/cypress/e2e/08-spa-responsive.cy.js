import { book, el, positionPattern } from '../support/helpers';

function expectNoHorizontalScroll() {
  cy.document().should((doc) => {
    expect(doc.documentElement.scrollWidth).to.be.at.most(doc.documentElement.clientWidth);
  });
}

describe('Single Page Application', () => {
  it('navigates between all screens without reloading the page', () => {
    cy.openLibrary();
    cy.window().then((win) => {
      win.spaMarker = 'no-reload';
    });

    cy.get(el('chapter-open')).first().click();
    cy.get(el('next-section')).click();
    cy.get(el('current-position')).invoke('text').should('match', positionPattern(1, 2));

    cy.search('protocol');
    cy.get(el('search-result')).first().find(el('search-result-link')).click();
    cy.get(el('section-heading')).should('be.visible');

    cy.get(el('bookmark-toggle')).click();
    cy.get(el('nav-bookmarks')).click();
    cy.get(el('bookmark-item')).first().find(el('bookmark-goto')).click();
    cy.get(el('section-heading')).should('be.visible');

    cy.get(el('nav-library')).click();
    cy.get(el('chapter-card')).should('have.length', book.chapters.length);

    cy.window().its('spaMarker').should('eq', 'no-reload');
  });
});

describe('Responsive layout', () => {
  [
    [375, 812],
    [768, 1024],
    [1280, 800],
  ].forEach(([width, height]) => {
    it(`fits the ${width}px width`, () => {
      cy.viewport(width, height);

      cy.openLibrary();
      cy.get(el('header-search-input')).should('be.visible');
      cy.get(el('chapter-open')).first().should('be.visible');
      expectNoHorizontalScroll();

      cy.get(el('chapter-open')).first().click();
      cy.get(el('section-content')).should('be.visible');
      cy.get(el('next-section')).should('be.visible');
      expectNoHorizontalScroll();

      // Оглавление видно сразу или по кнопке
      cy.get(el('toc')).then(($toc) => {
        if (!$toc.is(':visible')) {
          cy.get(el('toc-toggle')).should('be.visible').click();
        }
      });
      cy.get(el('toc-section')).first().should('be.visible');
    });
  });
});
