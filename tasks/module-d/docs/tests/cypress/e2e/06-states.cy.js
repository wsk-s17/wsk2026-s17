import { book, el, sections } from '../support/helpers';

// Видимых сломанных картинок раздела нет
function expectNoVisibleSectionImage() {
  cy.get('body').then(($body) => {
    expect($body.find(`${el('section-image')}:visible`).length).to.eq(0);
  });
}

describe('Error and empty states', () => {
  it('shows a message when nothing is found', () => {
    cy.openLibrary();
    cy.search('qwertyzxcv');

    cy.get(el('search-empty'))
      .should('be.visible')
      .and('contain', 'No results found.')
      .and('contain', 'Try another search term.');
    cy.get(el('search-result')).should('not.exist');
  });

  it('shows a fallback when a section image cannot be loaded', () => {
    cy.intercept('GET', '**/network-cables.webp', { statusCode: 404, body: '' });

    cy.openSection(1, 1);
    cy.get(el('section-heading')).should('be.visible');
    cy.get(el('image-fallback')).should('be.visible');
    expectNoVisibleSectionImage();
  });

  it('shows a fallback for the image that is missing in the source materials', () => {
    const item = sections.find((section) => section.section.image?.includes('image-optimisation'));

    cy.openSection(item.chapterNumber, item.sectionNumber);
    cy.get(el('section-heading')).should('contain', item.section.heading);
    cy.get(el('image-fallback')).should('be.visible');
    expectNoVisibleSectionImage();
  });

  it('shows the image when it loads', () => {
    cy.openSection(1, 1);
    cy.get(el('section-image'))
      .should('be.visible')
      .and(($image) => {
        expect($image[0].naturalWidth).to.be.greaterThan(0);
      });
    cy.get(el('image-fallback')).should('not.exist');
  });

  it('does not crash on a page that does not exist', () => {
    cy.visit('/this-page-does-not-exist');

    cy.get(el('not-found')).should('be.visible');
    cy.get(el('nav-library')).click();
    cy.get(el('chapter-card')).should('have.length', book.chapters.length);
  });

  it('does not crash on a section or chapter that does not exist', () => {
    cy.openSection(1, 2);

    cy.url().then((url) => {
      expect(url).to.contain('ch1-s2');

      cy.visit(url.replace('ch1-s2', 'ch1-s99'));
      cy.get(el('not-found')).should('be.visible');
      cy.get(el('header-search-input')).should('be.visible');

      cy.visit(url.replaceAll('ch1', 'ch99'));
      cy.get(el('not-found')).should('be.visible');
      cy.get(el('header-search-input')).should('be.visible');
    });
  });
});
