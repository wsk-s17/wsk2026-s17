# Module D: Interactive Frontend using an API

## INTRODUCTION

Competition Time: 3 hours

An educational company is developing a modern digital textbook for students.

The company needs a Single Page Application (SPA) that allows students to read
the textbook, navigate between chapters, search for information, save bookmarks
and customize their reading experience.

You are working as a Front-End Developer.

Your task is to develop the application according to the provided requirements,
design references and data files.

The application must provide a modern, responsive and accessible user
experience.

## PROJECT DESCRIPTION AND TASKS

### General Technical Requirements

The application must be built as an SPA: switching between sections (library,
chapter reading, search, bookmarks, settings) must not trigger a page reload.

Competitors may use plain HTML/CSS/JavaScript or a modern framework or library
(React, Vue).

All textbook data must be loaded from the provided `data.json` file; no
server-side storage is required.

Code must be organised into components/modules, use clear variable and function
names, and contain no unused code.

### Functional Requirements

#### Chapter Navigation

- Display a table of contents (list of chapters and sections) for the textbook.
- Navigate to the selected chapter/section without reloading the page.
- Show the user's current position within the textbook structure (e.g. “Chapter
  3 → Section 2”).
- Provide “Previous section” and “Next section” controls for sequential reading.

#### Content Search

- A search field accessible from any part of the application.
- Search must cover the headings and body text of the sections loaded from
  `data.json`.
- Search results must be shown as a list indicating the chapter/section and a
  short excerpt of the matched text.
- Selecting a search result must take the user to the corresponding section with
  the matched text highlighted.
- The “no results found” case must be handled correctly.

#### Bookmarks

- Allow the current section (or a specific paragraph) to be added to bookmarks.
- Provide a dedicated screen/panel listing all saved bookmarks.
- Selecting a bookmark must navigate to the corresponding location in the
  textbook.
- Allow bookmarks to be removed.
- Bookmarks must persist between sessions (e.g. via `localStorage`).

#### Reading Personalisation

- Change the font size of the text (at least 3 options, e.g. small / medium /
  large).
- Toggle the colour theme (at least a light and a dark theme).
- Adjust line spacing and/or text block width.
- Settings must persist between sessions.

#### Reading Progress

- Track and display how much of each chapter has been read (e.g. a percentage or
  a progress bar based on the sections visited).
- Display overall reading progress for the whole textbook (e.g. on the library
  screen or in the application header).
- Visually mark chapters/sections that are already completed in the table of
  contents and/or the library.
- Reading progress must persist between sessions (e.g. via `localStorage`),
  together with bookmarks and reading settings.
- Provide a way to reset reading progress.

### Design and Layout Requirements

- The application's appearance must follow the structure of the provided
  wireframes (`design/wireframes.pdf`) for the main screens; competitors may
  develop the visual style (colour, typography) themselves unless stated
  otherwise in the wireframes.
- The layout must adapt correctly to three reference widths: 375 px (mobile),
  768 px (tablet) and 1280 px and above (desktop).
- The interface must rem

### Accessibility Requirements

- Use semantic HTML markup (`header`, `nav`, `main`, `section`, `footer`, etc.).
- Provide `alt` attributes for all informative images.
- The application must be fully operable via keyboard (Tab, Enter, Esc, etc.),
  including a visible focus indicator.
- Use ARIA attributes where necessary (e.g. for the search field, modal dialogs,
  notifications).
- Ensure sufficient colour contrast between text and background in both themes

### Error and Empty States

The application must correctly handle:

#### No search results

No results found.

Try another search term.

#### Missing image

A suitable fallback must be displayed.

#### Invalid page

The application must not crash if an invalid page is requested.

#### Empty bookmarks

You don't have any bookmarks yet.

### SPA Requirement

The application must function as a Single Page Application.

Navigation between:

- chapters;
- pages;
- search results;
- bookmarks;

must not require a complete browser page reload.

The participant should maintain the application state appropriately.

### User Experience

The final application should provide:

- clear visual hierarchy;
- consistent spacing;
- readable typography;
- intuitive navigation;
- clear feedback;
- consistent interaction states.

The participant is expected to create a professional interface using the
provided content and assets.

### Technical Requirements

The participant must use the technologies specified by the competition
infrastructure.

The solution should demonstrate:

- component-based architecture;
- reusable UI components;
- dynamic rendering;
- JSON data handling;
- event handling;
- state management;
- browser storage;
- responsive CSS.

Avoid unnecessary duplication of code.

### Source Materials

Competitors are provided with the following materials:

| File / folder           | Purpose                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------- |
| `media/data.json`       | Textbook structure: chapters, sections, key terms (source data for reading).                        |
| `media/images/`         | Folder for images and supporting resources (the competitor may add to it).                          |
| `media//wireframes.pdf` | Low-fidelity wireframes of the main screens: library, chapter reading, search, bookmarks, settings. |

Structure of `data.json` (excerpt):

```json
{
	"book": {
		"title": "Foundations of Web Development",
		"subtitle": "A Practical Introduction for Front-End Developers",
		"author": "Editorial Team",
		"edition": "2nd edition",
		"language": "en",
		"coverImage": "assets/images/cover.webp",
		"coverImageAlt": "An open laptop showing code, used as the textbook cover image",
		"description": "A twelve-chapter introductory course covering how the web works."
	},
	"chapters": [
		{
			"id": "ch1",
			"number": 1,
			"title": "Introduction to the Internet and the Web",
			"sections": [
				{
					"id": "ch1-s1",
					"heading": "How the Internet Works",
					"content": "The Internet is a global network that connects.",
					"imageAlt": "Network cables plugged into a patch panel in a data centre",
					"keyTerms": ["internet", "protocol", "TCP/IP", "IP address", "packet"]
				}
			]
		}
	]
}
```

Competitors may extend the array of chapters/sections with their own test data
during development, provided the original field structure is preserved.

### Attributes for automated tests

The solution is checked by automated tests (Cypress). The tests find elements
only by the `data-cy` attribute, so the pages must contain the attributes from
the tables below. The tests use the original `data.json` and open chapters and
sections through the interface, so page URLs may be anything.

General rules:

1. The URL of an open section contains the section id from `data.json` (for
   example, `ch1-s2`). Any other application URL (for example,
   `/this-page-does-not-exist`) shows `not-found` and does not break the
   application.
2. The position in the textbook (`current-position`, `search-result-location`,
   `bookmark-location`) contains text like `Chapter 3 → Section 2`.
3. Progress (`overall-progress`, `chapter-progress`, `chapter-status`) contains a
   percentage in the form `N%`. `chapter-status` contains `Completed` for a fully
   read chapter and `Not started` for a chapter with no read sections.
4. A section counts as read once it has been opened. A read `toc-section` item
   has the attribute `data-completed="true"`; the current one has
   `aria-current="page"`.
5. Inactive `prev-section` / `next-section` (on the first and last section of the
   textbook) are absent, have the `disabled` attribute or `aria-disabled="true"`.
6. The `bookmark-toggle` button has `aria-pressed="true"` if the section is
   bookmarked and `aria-pressed="false"` if it is not.
7. The matched text in `search-result-excerpt` and in `section-content` (after
   opening a search result) is wrapped in a `<mark>` tag.
8. A search from `header-search-input` is started with the Enter key.
9. When open, `settings-panel` has `role="dialog"` and closes with the Esc key.
   Line spacing is an `input type="range"` with `min` and `max` attributes.
10. Resetting progress may ask for confirmation (`confirm`).
11. If an image fails to load, `image-fallback` is shown instead.

#### Header (on every screen)

| Attribute             | Element                                          |
| --------------------- | ------------------------------------------------ |
| `nav-library`         | Logo / textbook title (link to the library)      |
| `header-search-input` | Search field                                     |
| `nav-bookmarks`       | Link to the bookmarks screen                     |
| `settings-open`       | Button that opens the settings                   |
| `overall-progress`    | Overall textbook progress (`N%`)                 |

#### Library

| Attribute        | Element                                                    |
| ---------------- | ---------------------------------------------------------- |
| `chapter-card`   | Chapter card (in the chapter order from `data.json`)       |
| `chapter-title`  | Chapter number and title (`Chapter N. Title`)              |
| `chapter-status` | Chapter progress (`Completed` / `N% read` / `Not started`) |
| `chapter-open`   | Button that opens the chapter (inside `chapter-card`)      |

#### Chapter reading

| Attribute          | Element                                                         |
| ------------------ | --------------------------------------------------------------- |
| `current-position` | Current position (`Chapter 3 → Section 2`)                      |
| `toc`              | Table of contents                                               |
| `toc-toggle`       | Button that shows the table of contents (only if hidden on mobile) |
| `toc-section`      | Section item of the current chapter in the table of contents    |
| `section-heading`  | Section heading                                                 |
| `section-content`  | Section text                                                    |
| `section-image`    | Section image (`img`)                                           |
| `bookmark-toggle`  | Add / remove bookmark button                                    |
| `chapter-progress` | Progress of the current chapter (`N%`)                          |
| `prev-section`     | “Previous section” button                                       |
| `next-section`     | “Next section” button                                           |

#### Search

| Attribute                | Element                                          |
| ------------------------ | ------------------------------------------------ |
| `search-result`          | Search result                                    |
| `search-result-location` | Chapter and section (`Chapter 3 → Section 2`)    |
| `search-result-excerpt`  | Text excerpt with the match highlighted          |
| `search-result-link`     | Link to the section (inside `search-result`)     |
| `search-empty`           | “No results found.” message                      |

#### Bookmarks

| Attribute           | Element                                        |
| ------------------- | ---------------------------------------------- |
| `bookmark-item`     | Bookmark in the list                           |
| `bookmark-location` | Chapter and section (`Chapter 1 → Section 2`)  |
| `bookmark-excerpt`  | Excerpt of the section text                    |
| `bookmark-goto`     | Button that opens the section                  |
| `bookmark-remove`   | Button that removes the bookmark               |
| `bookmarks-empty`   | “You don't have any bookmarks yet.” message    |

#### Reading settings

| Attribute                                                            | Element                      |
| -------------------------------------------------------------------- | ---------------------------- |
| `settings-panel`                                                     | Settings panel               |
| `settings-close`                                                     | Button that closes the panel |
| `settings-font-small`, `settings-font-medium`, `settings-font-large` | Font size                    |
| `settings-theme-light`, `settings-theme-dark`                        | Colour theme                 |
| `settings-line-height`                                               | Line spacing                 |
| `progress-reset`                                                     | Reset reading progress button |

#### Errors

| Attribute        | Element                                   |
| ---------------- | ----------------------------------------- |
| `image-fallback` | Fallback for an image that failed to load |
| `not-found`      | Message about a page that does not exist  |
