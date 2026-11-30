import {
  el,
  findSection,
  findSections,
  parsePosition,
  positionPattern,
  sections,
} from '../support/helpers';

// Каждый результат указывает на ожидаемый раздел, без лишних
function expectResults(term, expected) {
  cy.get(el('search-result')).should('have.length', expected.length);

  cy.get(el('search-result')).each(($result) => {
    const location = $result.find(el('search-result-location')).text();
    const { chapterNumber, sectionNumber } = parsePosition(location);
    const item = findSection(chapterNumber, sectionNumber);

    expect(expected, location).to.include(item);

    // Совпадение в тексте подсвечено в отрывке
    if (item.section.content.toLowerCase().includes(term.toLowerCase())) {
      const marks = $result.find(`${el('search-result-excerpt')} mark`);
      expect(marks.length, `highlight in ${location}`).to.be.greaterThan(0);
      expect(marks.first().text().toLowerCase()).to.eq(term.toLowerCase());
    }
  });
}

describe('Content search', () => {
  it('has a search field on every screen', () => {
    cy.openLibrary();
    cy.get(el('header-search-input')).should('be.visible');

    cy.get(el('chapter-open')).first().click();
    cy.get(el('section-heading')).should('be.visible');
    cy.get(el('header-search-input')).should('be.visible');

    cy.get(el('nav-bookmarks')).click();
    cy.get(el('header-search-input')).should('be.visible');

    cy.search('web');
    cy.get(el('search-result')).should('have.length.greaterThan', 0);
    cy.get(el('header-search-input')).should('be.visible');
  });

  it('finds matches in the section text and shows location and excerpt', () => {
    const term = 'accessibility';
    const expected = findSections(term);

    expect(expected.length).to.be.greaterThan(1);

    cy.openLibrary();
    cy.search(term);
    expectResults(term, expected);
  });

  it('finds matches in section headings', () => {
    const term = 'promises';
    const expected = findSections(term);

    // В данных слово есть только в заголовке
    expect(expected.length).to.be.greaterThan(0);
    expect(sections.some((item) => item.section.content.toLowerCase().includes(term))).to.eq(false);

    cy.openLibrary();
    cy.search(term);
    expectResults(term, expected);
  });

  it('ignores letter case', () => {
    cy.openLibrary();
    cy.search('ACCESSIBILITY');
    expectResults('accessibility', findSections('accessibility'));
  });

  it('opens the selected result with the matched text highlighted', () => {
    const term = 'localStorage';
    const expected = findSections(term);

    cy.openLibrary();
    cy.search(term);
    cy.get(el('search-result')).should('have.length', expected.length);

    cy.get(el('search-result'))
      .last()
      .find(el('search-result-location'))
      .invoke('text')
      .then((location) => {
        const { chapterNumber, sectionNumber } = parsePosition(location);
        const item = findSection(chapterNumber, sectionNumber);

        cy.get(el('search-result')).last().find(el('search-result-link')).click();

        cy.get(el('current-position'))
          .invoke('text')
          .should('match', positionPattern(chapterNumber, sectionNumber));
        cy.get(el('section-heading')).should('contain', item.section.heading);
        cy.get(el('section-content'))
          .find('mark')
          .should('have.length.greaterThan', 0)
          .first()
          .invoke('text')
          .should('match', /^localstorage$/i);
      });
  });
});
