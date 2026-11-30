import { el, findSection, positionPattern } from '../support/helpers';

// Закладка на текущий раздел
function addBookmark(chapterNumber, sectionNumber) {
  cy.openSection(chapterNumber, sectionNumber);
  cy.get(el('bookmark-toggle')).should('have.attr', 'aria-pressed', 'false').click();
  cy.get(el('bookmark-toggle')).should('have.attr', 'aria-pressed', 'true');
}

describe('Bookmarks', () => {
  it('shows the empty state when there are no bookmarks', () => {
    cy.openLibrary();
    cy.get(el('nav-bookmarks')).click();

    cy.get(el('bookmarks-empty'))
      .should('be.visible')
      .and('contain', "You don't have any bookmarks yet");
    cy.get(el('bookmark-item')).should('not.exist');
  });

  it('adds the current section to the bookmarks list', () => {
    const item = findSection(1, 2);

    addBookmark(1, 2);
    cy.get(el('nav-bookmarks')).click();

    cy.get(el('bookmark-item')).should('have.length', 1);
    cy.get(el('bookmark-location')).invoke('text').should('match', positionPattern(1, 2));
    cy.get(el('bookmark-excerpt')).should('contain', item.section.content.slice(0, 40));
    cy.get(el('bookmarks-empty')).should('not.exist');
  });

  it('opens the bookmarked section', () => {
    const item = findSection(1, 2);

    addBookmark(1, 2);
    cy.get(el('nav-bookmarks')).click();
    cy.get(el('bookmark-goto')).click();

    cy.get(el('current-position')).invoke('text').should('match', positionPattern(1, 2));
    cy.get(el('section-heading')).should('contain', item.section.heading);
    cy.get(el('bookmark-toggle')).should('have.attr', 'aria-pressed', 'true');
  });

  it('removes a bookmark from the list', () => {
    addBookmark(1, 2);
    cy.get(el('nav-bookmarks')).click();
    cy.get(el('bookmark-remove')).click();

    cy.get(el('bookmark-item')).should('not.exist');
    cy.get(el('bookmarks-empty')).should('be.visible');
  });

  it('removes a bookmark with the button in the section', () => {
    addBookmark(1, 2);
    cy.get(el('bookmark-toggle')).click();
    cy.get(el('bookmark-toggle')).should('have.attr', 'aria-pressed', 'false');

    cy.get(el('nav-bookmarks')).click();
    cy.get(el('bookmarks-empty')).should('be.visible');
  });

  it('keeps bookmarks after reloading the page', () => {
    addBookmark(1, 2);
    addBookmark(3, 1);
    cy.get(el('nav-bookmarks')).click();
    cy.get(el('bookmark-item')).should('have.length', 2);

    cy.reload();
    cy.get(el('bookmark-item')).should('have.length', 2);
    cy.get(el('bookmark-location')).then(($locations) => {
      const texts = [...$locations].map((location) => location.textContent);
      expect(texts.some((text) => positionPattern(1, 2).test(text))).to.eq(true);
      expect(texts.some((text) => positionPattern(3, 1).test(text))).to.eq(true);
    });
  });
});
