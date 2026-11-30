import { el, getBackground, getContrast, getLuminance, getStyle } from '../support/helpers';

const fontSize = (element) => parseFloat(getStyle(element, 'fontSize'));
const lineHeight = (element) => parseFloat(getStyle(element, 'lineHeight'));
const bodyLuminance = (body) => getLuminance(getBackground(body));

// Текст раздела читается на своём фоне (WCAG AA)
function expectReadableText() {
  cy.get(el('section-content')).should(($content) => {
    const contrast = getContrast(getStyle($content[0], 'color'), getBackground($content[0]));
    expect(contrast, 'text contrast').to.be.at.least(4.5);
  });
}

describe('Reading personalisation', () => {
  it('opens the settings panel as a dialog and closes it with the button and Esc', () => {
    cy.openLibrary();

    cy.openSettings();
    cy.get(el('settings-panel')).should('have.attr', 'role', 'dialog');
    cy.closeSettings();

    cy.openSettings();
    cy.get(el('settings-panel')).type('{esc}');
    cy.get(el('settings-panel')).should('not.be.visible');
  });

  it('changes the font size with three options', () => {
    let smallSize;
    let mediumSize;

    cy.openSection(1);
    cy.openSettings();

    cy.get(el('settings-font-small')).click();
    cy.get(el('section-content')).then(($content) => {
      smallSize = fontSize($content[0]);
    });

    cy.get(el('settings-font-medium')).click();
    cy.get(el('section-content')).should(($content) => {
      mediumSize = fontSize($content[0]);
      expect(mediumSize).to.be.greaterThan(smallSize);
    });

    cy.get(el('settings-font-large')).click();
    cy.get(el('section-content')).should(($content) => {
      expect(fontSize($content[0])).to.be.greaterThan(mediumSize);
    });
  });

  it('switches between light and dark theme with readable text', () => {
    let lightLuminance;

    cy.openSection(1);
    cy.openSettings();

    cy.get(el('settings-theme-light')).click();
    cy.get('body').then(($body) => {
      lightLuminance = bodyLuminance($body[0]);
    });
    expectReadableText();

    cy.get(el('settings-theme-dark')).click();
    cy.get('body').should(($body) => {
      expect(bodyLuminance($body[0])).to.be.lessThan(lightLuminance);
    });
    expectReadableText();

    cy.get(el('settings-theme-light')).click();
    cy.get('body').should(($body) => {
      expect(bodyLuminance($body[0])).to.eq(lightLuminance);
    });
  });

  it('changes the line spacing', () => {
    let smallLineHeight;

    cy.openSection(1);
    cy.openSettings();

    cy.get(el('settings-line-height')).then(($input) => {
      cy.wrap($input).setRange($input.attr('min'));
    });
    cy.get(el('section-content')).then(($content) => {
      smallLineHeight = lineHeight($content[0]);
    });

    cy.get(el('settings-line-height')).then(($input) => {
      cy.wrap($input).setRange($input.attr('max'));
    });
    cy.get(el('section-content')).should(($content) => {
      expect(lineHeight($content[0])).to.be.greaterThan(smallLineHeight);
    });
  });

  it('keeps the settings after reloading the page', () => {
    const before = {};
    const changed = {};

    cy.openSection(1);
    cy.get(el('section-content')).then(($content) => {
      before.fontSize = fontSize($content[0]);
      before.lineHeight = lineHeight($content[0]);
    });
    cy.get('body').then(($body) => {
      before.luminance = bodyLuminance($body[0]);
    });

    cy.openSettings();
    cy.get(el('settings-font-large')).click();
    cy.get(el('settings-theme-dark')).click();
    cy.get(el('settings-line-height')).then(($input) => {
      cy.wrap($input).setRange($input.attr('max'));
    });

    cy.get(el('section-content')).should(($content) => {
      changed.fontSize = fontSize($content[0]);
      changed.lineHeight = lineHeight($content[0]);
      expect(changed.fontSize).to.be.greaterThan(before.fontSize);
      expect(changed.lineHeight).to.be.greaterThan(before.lineHeight);
    });
    cy.get('body').should(($body) => {
      changed.luminance = bodyLuminance($body[0]);
      expect(changed.luminance).to.be.lessThan(before.luminance);
    });

    cy.reload();
    cy.get(el('section-content')).should(($content) => {
      expect(fontSize($content[0])).to.eq(changed.fontSize);
      expect(lineHeight($content[0])).to.eq(changed.lineHeight);
    });
    cy.get('body').should(($body) => {
      expect(bodyLuminance($body[0])).to.eq(changed.luminance);
    });
  });
});
