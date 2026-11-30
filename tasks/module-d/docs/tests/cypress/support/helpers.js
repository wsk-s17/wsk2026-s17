import book from '../fixtures/data.json';

export { book };

export const el = (name) => `[data-cy="${name}"]`;

// Все разделы учебника: номер главы, номер раздела, сам раздел
export const sections = book.chapters.flatMap((chapter) =>
  chapter.sections.map((section, index) => ({
    chapterNumber: chapter.number,
    sectionNumber: index + 1,
    section,
  })),
);

export function findSection(chapterNumber, sectionNumber) {
  return sections.find(
    (item) => item.chapterNumber === chapterNumber && item.sectionNumber === sectionNumber,
  );
}

// Разделы, где слово есть в заголовке или тексте
export function findSections(term) {
  const text = term.toLowerCase();
  return sections.filter(
    (item) =>
      item.section.heading.toLowerCase().includes(text) ||
      item.section.content.toLowerCase().includes(text),
  );
}

// "Chapter 3 → Section 2": "Chapter 1" не совпадёт с "Chapter 10"
export function positionPattern(chapterNumber, sectionNumber) {
  return new RegExp(`Chapter ${chapterNumber}(?!\\d)[\\s\\S]*Section ${sectionNumber}(?!\\d)`);
}

// Номера главы и раздела из текста "Chapter 3 → Section 2"
export function parsePosition(text) {
  const match = text.match(/Chapter (\d+)\D+Section (\d+)/);
  return { chapterNumber: Number(match[1]), sectionNumber: Number(match[2]) };
}

// "25%", но не "125%"
export function percentPattern(percent) {
  return new RegExp(`(^|[^\\d])${percent}%`);
}

export function percentOf(read, total) {
  return Math.round((read / total) * 100);
}

function parseColor(text) {
  const [red, green, blue, alpha = 1] = text.match(/[\d.]+/g).map(Number);
  return { red, green, blue, alpha };
}

// Относительная яркость цвета по WCAG
export function getLuminance(colorText) {
  const { red, green, blue } = parseColor(colorText);
  const [r, g, b] = [red, green, blue].map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Коэффициент контраста WCAG (от 1 до 21)
export function getContrast(color, background) {
  const first = getLuminance(color);
  const second = getLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

// Первый непрозрачный фон вверх по дереву
export function getBackground(element) {
  let node = element;
  while (node && node.nodeType === 1) {
    const background = node.ownerDocument.defaultView.getComputedStyle(node).backgroundColor;
    if (parseColor(background).alpha > 0) return background;
    node = node.parentElement;
  }
  return 'rgb(255, 255, 255)';
}

export function getStyle(element, property) {
  return element.ownerDocument.defaultView.getComputedStyle(element)[property];
}
