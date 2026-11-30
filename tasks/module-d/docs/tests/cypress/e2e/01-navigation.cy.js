import { book, el, findSection, positionPattern } from '../support/helpers';

// Кнопка неактивна: её нет, она disabled или aria-disabled
function expectInactive(name) {
  cy.get('body').then(($body) => {
    const $button = $body.find(el(name));
    const isInactive =
      $button.length === 0 || $button.is(':disabled') || $button.attr('aria-disabled') === 'true';
    expect(isInactive, `${name} is inactive`).to.eq(true);
  });
}

describe('Chapter navigation', () => {
  it('shows the textbook title and cover', () => {
    cy.openLibrary();

    cy.get(el('nav-library')).should('be.visible').and('contain', book.book.title);
    cy.get(`img[alt="${book.book.coverImageAlt}"]`)
      .should('be.visible')
      .and(($image) => {
        expect($image[0].naturalWidth).to.be.greaterThan(0);
      });
  });

  it('shows every chapter of the textbook in the library', () => {
    cy.openLibrary();

    book.chapters.forEach((chapter, index) => {
      cy.get(el('chapter-card'))
        .eq(index)
        .find(el('chapter-title'))
        .should('contain', `Chapter ${chapter.number}`)
        .and('contain', chapter.title);
    });
  });

  it('opens a chapter with its table of contents and current position', () => {
    const chapter = book.chapters[2];

    cy.openSection(3);
    cy.get(el('section-heading')).should('contain', chapter.sections[0].heading);
    cy.get(el('section-content')).should('contain', chapter.sections[0].content.slice(0, 80));
    cy.get(el('current-position')).invoke('text').should('match', positionPattern(3, 1));

    cy.get(el('toc-section')).should('have.length', chapter.sections.length);
    chapter.sections.forEach((section, index) => {
      cy.get(el('toc-section')).eq(index).should('contain', section.heading);
    });
    cy.get(el('toc-section')).eq(0).should('have.attr', 'aria-current', 'page');
  });

  it('navigates to a section selected in the table of contents', () => {
    const item = findSection(3, 2);

    cy.openSection(3);
    cy.get(el('toc-section')).eq(1).click();

    cy.get(el('current-position')).invoke('text').should('match', positionPattern(3, 2));
    cy.get(el('section-heading')).should('contain', item.section.heading);
    cy.get(el('toc-section')).eq(1).should('have.attr', 'aria-current', 'page');
    cy.get(el('toc-section')).eq(0).should('not.have.attr', 'aria-current', 'page');
  });

  it('moves through sections with Previous and Next, also across chapters', () => {
    cy.openSection(1, 4);

    cy.get(el('next-section')).click();
    cy.get(el('current-position')).invoke('text').should('match', positionPattern(2, 1));
    cy.get(el('section-heading')).should('contain', findSection(2, 1).section.heading);

    cy.get(el('prev-section')).click();
    cy.get(el('current-position')).invoke('text').should('match', positionPattern(1, 4));
    cy.get(el('section-heading')).should('contain', findSection(1, 4).section.heading);
  });

  it('disables Previous on the first section and Next on the last one', () => {
    const lastChapter = book.chapters[book.chapters.length - 1];

    cy.openSection(1, 1);
    expectInactive('prev-section');
    cy.get(el('next-section')).should('be.visible').and('not.be.disabled');

    cy.openSection(lastChapter.number, lastChapter.sections.length);
    expectInactive('next-section');
    cy.get(el('prev-section')).should('be.visible').and('not.be.disabled');
  });

  it('returns to the library and supports the browser Back button', () => {
    cy.openSection(2, 2);

    cy.get(el('nav-library')).click();
    cy.get(el('chapter-card')).should('have.length', book.chapters.length);

    cy.go('back');
    cy.get(el('current-position')).invoke('text').should('match', positionPattern(2, 2));
  });
});
