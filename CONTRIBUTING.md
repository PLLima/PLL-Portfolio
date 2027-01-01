# Contributing

The rules that every change follows. How to set the project up is under [Development](docs/development.md), and how it is built under [Architecture](docs/architecture.md).

- [What belongs to a change](#what-belongs-to-a-change)
- [Commits](#commits)
- [Privacy](#privacy)
- [Accessibility and design](#accessibility-and-design)
- [Texts](#texts)

## What belongs to a change

1. **The cause**, not only the symptom.
2. **Tests.** At least 95% of the statements, branches, functions, and lines stay covered. Write the missing test instead of lowering the limit or leaving a file out.
3. **The documents**, when something works in another way.
4. **The [checks](docs/development.md#checks-before-a-commit)**, without an error or a warning.

## Commits

- One fix or feature per commit, with its tests and documents.
- The first line follows [Conventional Commits](https://www.conventionalcommits.org): `fix(theme): make red text readable in the dark theme`.
- A push to `main` [publishes the site](docs/deployment.md#how-a-deployment-works).

## Privacy

- **Never put** a key, a password, or private data in code, tests, or documents.
- The server reads only the collections `professionals` and `resumes`.
- A new public field is added to the list in `server/sanitizePortfolio.js`, to `PublicPortfolio` in `src/types/database.ts`, and to their tests, all in one commit.
- Optional data can be missing, `null`, or blank. All three look the same on the page: no dead link, and no empty space.
- `docs/database-structure.md` and `docs/cloudinary-structure.md` are maintained in another place. Do not change them here.

## Accessibility and design

- New parts meet WCAG 2.1 AA: they work with the keyboard, have a visible focus and a name, and respect reduced motion.
- Red text uses `text-primary-text`. `text-primary` is for icons and decoration.
- The browser chooses the cursor. Only the language menu is an exception.
- Animations follow the [rules for motion](docs/architecture.md#motion).
- Look at every change in both themes, in the three languages, and from 320 pixels wide.

## Texts

- Every text that people see or hear, also an `aria-label`, is in English, French, and Portuguese.
- French has a non-breaking space before a colon (`\u00A0:`).
- When a shortcut changes, change `KeyboardShortcutsHelp.tsx` and the [list of shortcuts](docs/architecture.md#accessibility), too.
