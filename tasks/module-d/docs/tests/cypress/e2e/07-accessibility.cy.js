import { el, getStyle } from '../support/helpers';

// Индикатор фокуса: outline или box-shadow
function hasVisibleFocus(element) {
  const outline = getStyle(element, 'outlineStyle') !== 'none' && parseFloat(getStyle(element, 'outlineWidth')) > 0;
  const shadow = getStyle(element, 'boxShadow') !== 'none';
  return outline || shadow;
}

function expectAltOnImages() {
  cy.get('img').each(($image) => {
    expect($image.attr('alt'), `alt of ${$image.attr('src')}`).to.be.a('string').and.not.be.empty;
  });
}

describe('Accessibility', () => {
  it('uses semantic landmarks', () => {
    cy.openLibrary();
    cy.get('header').should('exist');
    cy.get('nav').should('exist');
    cy.get('main').should('have.length', 1);
    cy.get('footer').should('exist');

    cy.get(el('chapter-open')).first().click();
    cy.get('main').find('article, section').should('exist');
  });

  it('gives every image an alt text', () => {
    cy.openLibrary();
    expectAltOnImages();

    cy.openSection(1, 1);
    cy.get(el('section-image')).should('be.visible');
    expectAltOnImages();
  });

  it('labels the search field', () => {
    cy.openLibrary();
    cy.get(el('header-search-input')).then(($input) => {
      const input = $input[0];
      const hasLabel =
        Boolean(input.getAttribute('aria-label')) ||
        Boolean(input.getAttribute('aria-labelledby')) ||
        input.labels.length > 0;
      expect(hasLabel, 'search field has an accessible name').to.eq(true);
    });
  });

  it('moves the focus with Tab and shows a visible focus indicator', () => {
    cy.openLibrary();

    for (let step = 0; step < 6; step++) {
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.focused().should(($focused) => {
        expect($focused[0].tagName).not.to.eq('BODY');
        expect(hasVisibleFocus($focused[0]), `focus on ${$focused[0].outerHTML.slice(0, 80)}`).to.eq(true);
      });
    }
  });

  it('searches with the keyboard', () => {
    cy.openLibrary();
    cy.get(el('header-search-input')).focus().type('protocol{enter}');
    cy.get(el('search-result')).should('have.length.greaterThan', 0);
  });

  it('exposes the bookmark state to assistive technology', () => {
    cy.openSection(1);
    cy.get(el('bookmark-toggle')).should('have.attr', 'aria-pressed', 'false').click();
    cy.get(el('bookmark-toggle')).should('have.attr', 'aria-pressed', 'true');
  });
});
