import { book, el, percentOf, percentPattern, positionPattern, sections } from '../support/helpers';

const firstChapter = book.chapters[0];

// Пройти всю первую главу кнопкой Next
function readFirstChapter() {
  cy.openSection(1);
  for (let number = 2; number <= firstChapter.sections.length; number++) {
    cy.get(el('next-section')).click();
    cy.get(el('current-position')).invoke('text').should('match', positionPattern(1, number));
  }
}

function expectChapterStatus(index, pattern) {
  cy.get(el('chapter-card')).eq(index).find(el('chapter-status')).invoke('text').should('match', pattern);
}

function expectNothingRead() {
  cy.get(el('overall-progress')).invoke('text').should('match', percentPattern(0));
  cy.get(el('chapter-status')).each(($status) => {
    expect($status.text()).to.contain('Not started');
  });
}

describe('Reading progress', () => {
  it('starts with no progress', () => {
    cy.openLibrary();
    expectNothingRead();
  });

  it('tracks chapter and overall progress by visited sections', () => {
    const chapterPercent = percentOf(1, firstChapter.sections.length);

    cy.openSection(1);
    cy.get(el('chapter-progress')).invoke('text').should('match', percentPattern(chapterPercent));
    cy.get(el('overall-progress'))
      .invoke('text')
      .should('match', percentPattern(percentOf(1, sections.length)));
    cy.get(el('toc-section')).eq(0).should('have.attr', 'data-completed', 'true');
    cy.get(el('toc-section')).eq(1).should('not.have.attr', 'data-completed', 'true');

    cy.get(el('nav-library')).click();
    expectChapterStatus(0, percentPattern(chapterPercent));
    expectChapterStatus(1, /Not started/);
  });

  it('marks a completed chapter and its sections', () => {
    readFirstChapter();

    cy.get(el('chapter-progress')).invoke('text').should('match', percentPattern(100));
    cy.get(el('toc-section')).each(($section) => {
      expect($section.attr('data-completed')).to.eq('true');
    });

    cy.get(el('nav-library')).click();
    expectChapterStatus(0, /Completed/);
    cy.get(el('overall-progress'))
      .invoke('text')
      .should('match', percentPattern(percentOf(firstChapter.sections.length, sections.length)));
  });

  it('keeps progress after reloading the page', () => {
    const chapterPercent = percentOf(2, firstChapter.sections.length);

    cy.openSection(1, 2);
    cy.reload();
    cy.get(el('chapter-progress')).invoke('text').should('match', percentPattern(chapterPercent));

    cy.get(el('nav-library')).click();
    expectChapterStatus(0, percentPattern(chapterPercent));
  });

  it('resets the reading progress', () => {
    readFirstChapter();

    cy.openSettings();
    cy.get(el('progress-reset')).click();
    cy.get(el('overall-progress')).invoke('text').should('match', percentPattern(0));
    cy.closeSettings();

    cy.get(el('nav-library')).click();
    expectNothingRead();

    cy.reload();
    cy.get(el('chapter-card')).should('have.length', book.chapters.length);
    expectNothingRead();
  });
});
