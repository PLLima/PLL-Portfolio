# Architecture

How the website is built, and why. To run and change it, see [Development](development.md).

- [From the database to the page](#from-the-database-to-the-page)
- [What is published](#what-is-published)
- [Resumes](#resumes)
- [Languages](#languages)
- [Theme](#theme)
- [Accessibility](#accessibility)
- [Motion](#motion)
- [Search engines and shared links](#search-engines-and-shared-links)
- [Project map](#project-map)

## From the database to the page

```mermaid
flowchart LR
    DB[("MongoDB<br/>professionals, resumes")] --> Read["Read and choose<br/>portfolioData.js"]
    Read --> Clean["Keep public fields only<br/>sanitizePortfolio.js"]
    Clean -->|"Build: fetch-db.js"| JSON["portfolio.json"]
    Clean -->|"Development: index.js"| API["/api/portfolio"]
    JSON --> Site["Static site<br/>GitHub Pages, Cloudflare"]
    API --> Dev["Development site<br/>localhost:8080"]
```

- **The public site has no server.** The content is read once, while the site is built, and published as a static file.
- **Development reads the database directly,** through a small Express server and the same filter.
- **Texts of the interface** are in `src/i18n/locales/`. **Everything about the career** is in MongoDB, and is maintained with [Career Architect](https://github.com/PLLima/career-architect).

## What is published

`server/sanitizePortfolio.js` keeps a list of the allowed fields. A field that is not on the list is not published, so a new field in the database stays private until somebody adds it.

- **Entries:** experiences, education, projects, volunteering, and achievements need `metadata.showOnWebsite: true`. Focus areas are left out with `metadata.isActive: false`.
- **Never published:** the `_id` of the profile, the phone number, `contact.website`, the `metadata` of the profile, the interests, and the fields that only the resumes use.
- **Contact:** a missing, `null`, or blank LinkedIn or GitHub address is left out, and the page shows neither a link nor its space.
- **Dates:** `endDate` is a month (`"2026-06"`) or `null`, which means ongoing. `courseworkEndDate` is optional.
- **Projects:** they are sorted by `priorityScore`. The first six are shown, or as many as `metadata.websiteMaxProjects` says, from 1 to 50. No other section has a limit.

The server code reads only the collections `professionals` and `resumes`. A test fails when it names any other.

The type `PublicPortfolio` in `src/types/database.ts` has the same fields as the list. Using a private field in a component is therefore an error before the site is even built.

### What the sections show

- **Projects, education, and volunteering** show the short description. **Experiences** show the detailed points, including roles that are not in the one-page resume.
- **Volunteering** is the end of the experience timeline. Without a visible entry, its title is not there either.
- **A volunteering text without a translation** appears in another language, marked with its `lang` for screen readers.

## Resumes

**Which one.** For each language, the site takes the newest `generalist_online_resume` from the `resumes` collection. Resumes with the older role name `Generalist Online Resume` count, too.

The build asks each address once. It leaves out an address that answers with 401, 403, 404, or 410, so that the one in `.env` takes over. After a timeout or a server error, it keeps the address.

**Download and print.** The **Download CV** button and `Ctrl + P` share `loadResumePdf` in `src/config/assets.ts`. It tries these in order:

1. The address from the content that the page has loaded
2. The address from a fresh copy of `portfolio.json`, in case the site was deployed since
3. The address from `.env`

Each file has to begin like a PDF. If all three fail, a message says so, and no broken page is opened.

Printing the page in another way shows a note that points to the resume.

## Languages

- The site speaks English, French, and Brazilian Portuguese.
- Detection checks `?lang=en|pt|fr` first (matching `public/sitemap.xml`), then a language chosen by hand in `localStorage`, then the browser's language. Visitors who never pick a language keep following their browser.
- Choosing a language in the header saves it in `localStorage` and clears any `?lang=` query parameter so reloading keeps the choice.
- The database writes `pt-br`, and the interface `pt`. `usePortfolioData.ts` translates between them.
- Flags are drawn as SVG in `CountryFlag.tsx`, because Windows has no flag emojis.
- In the database, `*text*` means bold and `**text**` italic.

## Theme

- **Colors:** Mexican Red (`#A52834`) on `#fafafa` in the light theme, and on `#101318` in the dark one.
- **Red text** uses `text-primary-text`, which is lighter in the dark theme to stay readable. `text-primary` is for icons and decoration only.
- **Fonts:** Playfair Display for headings, Source Sans 3 for text.
- **The theme follows the system** while the page is open. A choice by hand is remembered and shared between tabs, until it matches the system again. Manual switches cross-fade the root over 240 ms with the View Transitions API and fall back to an instant swap when unsupported or under reduced motion.
- **No flash:** a small script in `index.html` sets the theme before the first paint. The browser's own bars change along. The tab icon follows the system only, because the tab has the color of the system.

## Accessibility

The site meets WCAG 2.1 AA: semantic landmarks, a link to skip to the content, visible focus, names in the language of the page (including the 404 page), and a contrast of at least 4.5:1 for red text, resting project tags, and card text at the center of the pointer glow.

| Shortcut | What it does |
| :--- | :--- |
| `Alt + 1` to `Alt + 6` | Goes to About, Skills, Experience, Education, Projects, or Contact |
| `Home`, `End` | Goes to the top, or to Contact |
| `?` | Opens and closes the list of shortcuts |
| `Esc` | Closes it |
| `Ctrl + P` or `Cmd + P` | Prints the resume in the current language |

## Motion

Framer Motion and CSS, without sound, WebGL, or a changed scroll. The shared curves and durations are in `src/lib/motion.ts` and `src/index.css`.

- **Only cheap properties move:** `transform`, `opacity`, `clip-path`, and the strokes of SVG drawings. The one exception is the 1 px wrapping underline of inline text links (`ExternalTextLink.tsx`), which animates `background-size`.
- **Reduced motion is respected everywhere,** through `MotionConfig`, `useReducedMotion()`, stylesheet clamps, and `src/utils/scroll.ts` (for navigation links, keyboard shortcuts, and `BackToTop`).
- **Cards and popovers** share `SurfaceCard.tsx`: hover lift (disabled via `lift={false}` for the opaque mobile menu and Keyboard Shortcuts modal), top hairline sweep, optional solid left accent bar, and a `transform`-moved 720 px radial pointer glow throttled to one animation frame (over text at `0.10` in the light theme, behind text via `isolation: isolate` at `0.17` in the dark theme, and off on touch and under reduced motion).
- **Icons and bridges:** `AnimatedIcon.tsx` and `DynamicIcon.tsx` measure any Lucide SVG at runtime and draw strokes on hover/focus with a mouse, once on scroll-in (staggered in batches of 8) and on tap on touch, and on mount for icon swaps and dialogs. `CountryBridge.tsx` shares the 28×14 Brazil → France curved arrow across the hero badge and Double Degree banner.
- **Navigation and layout:** `Header.tsx` locks its sliding indicator during programmatic scroll jumps so it glides directly to the clicked section and highlights Contact at the bottom of the page. Education and Projects align card descriptions across multi-column rows via CSS `subgrid`, and the hero portrait serves sized Cloudinary `srcSet` images (`480`, `864`, `1296` px) separated from its scroll parallax wrapper.
- **The scroll cue** pauses while offscreen and illuminates its chevron tip red as each downward pulse arrives.

[Corrections to the animations](frontend-polish-backlog.md) still tracks real-device mobile and tablet scrolling confirmation.

## Search engines and shared links

- `index.html` has the tags for shared links, the canonical address, and a JSON-LD description of the person, without a phone number.
- `src/utils/jsonLd.ts` keeps the contact data of that description in step with the profile.
- The link to the resume says `nofollow`.
- `robots.txt` has a rule against PDFs. It does not reach the resumes, which are on Cloudinary, nor Googlebot and Bingbot, which have a group of their own.

## Project map

| Path | What is in it |
| :--- | :--- |
| `server/portfolioData.js` | Reads the profile, chooses the resumes, and limits the projects |
| `server/sanitizePortfolio.js` | The list of public fields |
| `server/fetch-db.js`, `server/index.js` | Write the content for a build, or serve it in development |
| `src/components/` | The sections of the page, and the parts that they share |
| `src/components/ui/` | Basic parts from shadcn/ui |
| `src/config/assets.ts` | Addresses of pictures and resumes, and the download of a resume |
| `src/hooks/` | Content, theme, keyboard, and the language of the document |
| `src/lib/motion.ts` | Curves, durations, and delays |
| `src/utils/` | Dates, contact links, bold and italic text, JSON-LD, missing translations, scroll helpers, and the tab icon |
| `src/i18n/` | Language detection (`?lang=`, `localStorage`, browser), manual persistence, and UI texts in three languages |
| `src/types/database.ts` | The types of the database and of the public content |
| `public/` | The stored content, icons, `robots.txt`, and the sitemap |
| `scripts/` | The report and the badges of CI, and the check of a build |
| `tests/` | The [tests](development.md#tests-and-coverage) of the server and the interface |
| `docs/database-structure.md`, `docs/cloudinary-structure.md` | Links to files shared with Career Architect, which exist only on the owner's computer |
