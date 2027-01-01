# PLL — Personal Portfolio

[![CI](https://github.com/PLLima/PLL-Portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/PLLima/PLL-Portfolio/actions/workflows/ci.yml)
[![Deploy](https://github.com/PLLima/PLL-Portfolio/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/PLLima/PLL-Portfolio/actions/workflows/deploy.yml)
[![Tests](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FPLLima%2FPLL-Portfolio%2Fbadges%2Ftests.json)](https://github.com/PLLima/PLL-Portfolio/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FPLLima%2FPLL-Portfolio%2Fbadges%2Fcoverage.json)](https://github.com/PLLima/PLL-Portfolio/actions/workflows/ci.yml)
[![Website](https://img.shields.io/website?url=https%3A%2F%2Fpllima.com&label=pllima.com)](https://pllima.com)

Personal portfolio website for **Pedro Lubaszewski Lima** — Software & Machine Learning Engineer, tailored toward tech-finance, software engineering, and machine learning roles.

Built with React 18, TypeScript, and Vite using a **build-time Static Site Generation (SSG)** pipeline: dynamic profile content and active localized CV PDFs live in MongoDB, get fetched and sanitized during CI builds, and ship as static files on GitHub Pages behind Cloudflare with zero runtime backend.

---

## Contents

- [Architecture at a Glance](#architecture-at-a-glance)
- [Features & Engineering Details](#features--engineering-details)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Automated Testing & CI Monitoring](#automated-testing--ci-monitoring)
- [Project Map](#project-map)
- [Deployment & Environment](#deployment--environment)
- [Maintenance Checklist](#maintenance-checklist)

---

## Architecture at a Glance

Static UI labels live in `react-i18next` locale files (`EN`, `PT-BR`, `FR`), static image and fallback resume URLs live in `.env` (consumed through `src/config/assets.ts`), and all dynamic career records (`About`, `Experience`, `Education`, `Projects`, `Volunteering`, `Skills`, `Achievements`, `Interests`, `FocusAreas`) alongside active `generalist_online_resume` PDF URLs are maintained in MongoDB (`portfolio` database).

```mermaid
flowchart LR
    DB["MongoDB (portfolio)<br/>professionals + resumes"] --> Fetch["Build / Dev Data Layer<br/>server/portfolioData.js"]
    Fetch --> Sanitize["Privacy Filter<br/>server/sanitizePortfolio.js"]
    Sanitize -->|"Production (fetch-db.js)"| JSON["Static Snapshot<br/>public/data/portfolio.json"]
    Sanitize -->|"Development (server/index.js)"| API["Express Dev API<br/>GET /api/portfolio"]
    JSON --> Vite["Vite Static Bundle<br/>GitHub Pages + Cloudflare"]
    API --> DevClient["Vite Dev Server<br/>localhost:8080"]
    Env[".env Public Assets<br/>Images + Fallback CV URLs"] --> Vite
    Env --> DevClient
```

- **Production (SSG):** GitHub Actions runs `node server/fetch-db.js`, verifies HTTP reachability of resolved CV URLs, strips private/hidden fields, sorts visible projects by descending `priorityScore` and caps them to `professionals.metadata.websiteMaxProjects` (whole number 1–50, default 6), compiles `public/data/portfolio.json`, and deploys the static Vite bundle to GitHub Pages.
- **Development (Live DB):** Running `node server/index.js` alongside `npm run dev` proxies `/api/portfolio` directly to MongoDB through Express so database edits appear without rebuilding.
- **Website vs. CV granularity:** `Projects` and `Education` display `briefDescription` on the website, while `Experiences` display `detailedDescription` bullet points (including extra roles such as Physics Tutor omitted from the concise PDF CV). Complete records remain in MongoDB for automated CV generation.
- **Volunteering block:** The experience timeline ends with a small **Volunteering** block (`VolunteeringBlock.tsx`): a label on the same line, followed by smaller cards that go on changing sides (`TimelineItem.tsx`, shared with the experiences). It lists the `volunteering` entries with `metadata.showOnWebsite === true`, the latest first. It shows, and the public data contains, only `roleTitle`, `organization`, `organizationUrl`, `location`, `timeline` (`startDate`, `endDate`; no `endDate` means ongoing), and `briefDescription`, next to `_id` and `metadata.showOnWebsite`. A text without a translation appears in another language with its `lang`. Without a visible entry, neither the title nor its space is there. `Interests` are never published.

---

## Features & Engineering Details

### Internationalization (EN, PT-BR, FR)
- Automatic browser language detection via `i18next-browser-languagedetector` with a manual language switcher (`LanguageSelector.tsx`).
- Recursive `pt-br` / `pt-BR` to `pt` key mapping in `usePortfolioData.ts` so MongoDB documents align with `react-i18next`.
- Localized PDF CV resolution per active language (`Resume_EN`, `CV_FR`, `Curriculo_PT-BR`).
- Inline SVG country flags (`CountryFlag.tsx`) instead of Unicode flag emojis so flags render consistently on Windows Chromium browsers (where Segoe UI Emoji omits regional flag glyphs), Linux, macOS, mobile, and TVs.

### Dual Theme, Live OS Sync & Brand Identity
- **Accent color:** Mexican Red (`#A52834`). Red text and links use `text-primary-text`, which is lighter in the dark theme to reach a contrast of 4.5:1; `text-primary` is only for icons and decoration.
- **Typography:** *Playfair Display* for headings and *Source Sans 3* for body copy.
- **Live OS tracking:** `useTheme.ts` subscribes to `prefers-color-scheme` (`change`, `focus`, `visibilitychange`, with `matchMedia` / `addListener` guards for legacy browsers and Smart TVs) and coordinates across tabs via `storage` events under `pll-theme-override`. Switching manually back to the OS theme clears the override so live tracking resumes automatically.
- **Zero-flash & browser chrome sync:** An inline pre-paint script in `index.html` prevents FOUC, while `<meta name="color-scheme">` and live `<meta name="theme-color">` (`#fafafa` light / `#101318` dark) keep browser chrome matched to the active theme.
- **Icons & manifest:** `src/utils/favicon.ts` updates `link[rel="icon"][type="image/svg+xml"]` in place with `#000000` / `#ffffff` fills so Chromium and Firefox repaint the tab icon immediately without reloading, while preserving multi-resolution `favicon.ico`, `favicon-48x48.png`, opaque `#101318` dark-tile mobile Home Screen PNGs (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`), and `site.webmanifest`.

### Accessibility, Motion Discipline & Keyboard Navigation (WCAG 2.1 AA)
- Semantic HTML landmarks, skip-to-content link (`SkipToContent.tsx`), ARIA annotations, static high-contrast focus rings (zero continuous shadow repaints), and native browser cursor preservation (`cursor.test.ts`).
- Silent, WebGL-free, native-scroll motion system (`src/lib/motion.ts`, `<MotionConfig reducedMotion="user">`, `useReducedMotion()`, and `@media (prefers-reduced-motion: reduce)`): instant-paint hero choreography (masked typography reveals, SVG-drawn portrait ring, inner masked portrait parallax, viewport-gated scroll indicator), `IntersectionObserver` + `layoutId` active navigation indicator with accessible vertical slot-rollover links, SVG scroll-progress ring on `BackToTop`, universal Lucide SVG path-retrace animations (`DynamicIcon.tsx` for dynamic `focusAreas`), scroll-drawn Mexican Red career spine (`ExperienceSection.tsx`), Double Degree SVG bridge arc (`EducationSection.tsx`), derived tech-stack project filter with pointer-reactive hairline spotlight (`ProjectsSection.tsx`), and client-side `Europe/Paris` local time (`ContactSection.tsx`).

| Shortcut | Action |
| :--- | :--- |
| `Alt + 1` – `Alt + 6` | Jump to section (`About`, `Skills`, `Experience`, `Education`, `Projects`, `Contact`) |
| `Home` / `End` | Scroll to top / jump to Contact |
| `?` or `/` | Toggle the keyboard shortcuts modal |
| `Esc` | Close the keyboard shortcuts modal |
| `Ctrl + P` / `Cmd + P` | Print the localized PDF CV directly |

### Print & PDF Delivery
- Native webpage printing hides the site (`print:hidden`) and displays `#print-warning`, directing visitors to download the localized PDF CV. Print rules in `src/index.css` preserve exact colors and configure A4 margins.
- Pressing `Ctrl+P` / `Cmd+P` is intercepted by `useKeyboardNavigation.ts`, and clicking **Download CV** is handled by `HeroSection.tsx`. Both delegate to the shared `loadResumePdf` / `fetchResumePdfWithFallback` flow in `src/config/assets.ts`, which resolves the localized PDF via `resolveResumeUrl` (accepting versioned Cloudinary `/v<number>/` paths from MongoDB `publicResumes` and fixed `.env` fallback URLs), retries with a fresh `cache: 'no-store'` fetch of `/data/portfolio.json` if the initial link fails (covering pages left open across deploys), then tries the fixed `.env` fallback, validates `%PDF-` magic bytes, and wraps the bytes as an explicit `application/pdf` `Blob`. If all attempts fail, `ResumeDownloadAlert.tsx` displays a localized accessible `role="alert"` message without opening any failed URL in a new tab.

> [!IMPORTANT]
> Verify both `Ctrl+P` / `Cmd+P` printing and the **Download CV** button whenever Cloudinary delivery settings or fallback resume URLs in `.env` change.

### SEO, Privacy & Social Sharing
- Open Graph and Twitter Card tags, canonical URL (`https://pllima.com`), multilingual `public/sitemap.xml`, and `public/robots.txt` (`Disallow: /*.pdf$` to block crawler indexing of raw PDFs).
- JSON-LD `Person` schema in `index.html` exposes `contact@pllima.com` and the metropolitan Paris area while excluding personal phone numbers; `src/utils/jsonLd.ts` keeps `email` and `sameAs` synchronized at runtime with populated optional contact fields so omitted `linkedin`/`github` values never emit dead links.
- External Cloudinary resume links include `rel="nofollow noopener noreferrer"`.
- Build-time and dev API sanitization (`server/sanitizePortfolio.js`) applies a strict field allowlist on top of visibility filters (`showOnWebsite === true`, `focusAreas.metadata.isActive !== false`) so only UI-rendered fields ship publicly; the profile's `_id`, `contact.phone`, `contact.website`, top-level `metadata`, `interests`, CV-only subfields, and any unknown fields are dropped automatically, unset/blank optional `contact.linkedin` and `contact.github` keys and unset `education[].timeline.courseworkEndDate` keys are omitted cleanly, and `timeline.endDate` is normalized to `YearMonth | null`.

> [!IMPORTANT]
> When changing branding or meta tags, update `index.html` and regenerate the Open Graph social preview image if needed.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite |
| **Styling & UI** | TailwindCSS, shadcn/ui, Radix UI, Framer Motion |
| **Internationalization** | `react-i18next`, `i18next-browser-languagedetector` |
| **Data & State** | `@tanstack/react-query` (SSG / dev API), custom external theme store (`useSyncExternalStore`) |
| **Build-Time / Dev Backend** | Node.js 24, Express (local dev only), MongoDB + Mongoose |
| **Testing & Quality** | Vitest, Testing Library, V8 Coverage, ESLint, TypeScript (`tsc`) |
| **CI/CD & Hosting** | GitHub Actions, GitHub Pages, Cloudflare |

---

## Quick Start

> [!NOTE]
> Commands assume `npm` and Node.js 24+. Adjust accordingly if using another package manager.

### 1. Install Dependencies

```bash
npm install
npm install --prefix server
```

### 2. Configure Private Database Credentials (Live Dev Only)

Copy `.env.example` into a local `.env.local` file (gitignored) and populate `MONGODB_URI` if you want to query MongoDB locally or run `npm run fetch-db`. Public Cloudinary asset and fallback resume URLs already live in the committed `.env`.

### 3. Run Locally with Live MongoDB Updates

Open two terminals:

```bash
# Terminal 1 — Express API (port 5001)
node server/index.js

# Terminal 2 — Vite dev server (port 8080, proxies /api to port 5001)
npm run dev
```

### Available Commands

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the Vite dev server |
| `npm run fetch-db` | Connect to MongoDB, sanitize data, and write `public/data/portfolio.json` |
| `npm run build` | Run `fetch-db` (`prebuild`), compile the Vite bundle, and verify zero circular chunk imports + bundle boot |
| `npm run build:ci` | Compile the Vite bundle using existing `public/data/portfolio.json` (no DB required) and run `verify:bundle` |
| `npm run verify:bundle` | Inspect `dist/assets/*.js` for circular static imports and run a V8 ESM + JSDOM boot smoke test |
| `npm run preview` | Preview the production `dist/` build locally |
| `npm run lint` | Run ESLint across TypeScript/TSX sources and tests |
| `npm run typecheck` | Type-check both `tsconfig.app.json` and `tsconfig.node.json` |
| `npm test` | Run the full Vitest suite once |
| `npm run test:watch` | Run Vitest in interactive watch mode |
| `npm run test:coverage` | Run tests with V8 coverage and threshold enforcement |
| `npm run check` | Run lint, typecheck, and test coverage in sequence |

---

## Automated Testing & CI Monitoring

The status badges at the top of this README track both live GitHub Actions workflows and persistent test metrics:

- **CI (`.github/workflows/ci.yml`):** Triggers on every push to `main`, every pull request targeting `main`, and manual `workflow_dispatch`. Runs ESLint, TypeScript typechecking, the Vitest suite with V8 coverage thresholds (**95% minimum across statements, branches, functions, and lines**), and a static Vite production build check (`npm run build:ci`).
- **Tests & Coverage Badges (orphan `badges` branch):** On `main` pushes and manual runs, `scripts/generate-badges.mjs` emits Shields.io endpoint JSON (`tests.json`, `coverage.json`) and a scoped `publish-badges` job force-pushes a single-commit orphan `badges` branch when metrics change. Because Git branches do not expire, exact pass counts and coverage percentages stay visible in the README indefinitely without adding commits to `main`.
- **Deploy (`.github/workflows/deploy.yml`):** Triggers on pushes to `main` and external `workflow_dispatch` calls to pull fresh MongoDB data and publish to GitHub Pages.

Every CI run also publishes a formatted **CI Quality & Test Report** directly in the GitHub Actions Job Summary (generated by `scripts/ci-summary.mjs`) containing pipeline outcomes, per-suite test counts and timings, and a collapsible per-file V8 coverage table, and uploads the HTML coverage report and raw JSON results as a downloadable `ci-test-reports` artifact (90-day retention, GitHub's maximum). Click the **CI**, **Tests**, or **Coverage** badge at the top of this README to view the latest run report.

### Test Suite Coverage

| Suite | Scope & Invariants Protected |
| :--- | :--- |
| `tests/server/sanitizePortfolio.test.ts` | Pure deep-cloning, strict UI-only field allowlist across top level, sections, `contact`, `metadata`, and `timeline`, unknown-field stripping, `showOnWebsite === true` and active `focusAreas` filtering, HTTPS-only `publicResumes` validation, and `PublicPortfolio` type boundary |
| `tests/server/portfolioData.test.ts` | `PROFESSIONAL_ID` validation and `_id` lookup errors, language normalization, `generalist_online_resume` & legacy `targetRole` matching, `ObjectId`/string candidate queries, newest resume tie-breaking, HTTP reachability filtering (drops 401/403/404/410, fails open on 5xx/timeouts), project `priorityScore` sorting, `websiteMaxProjects` validation & slicing (1–50, default 6), and `fetch-db.js` snapshot generation |
| `tests/server/collectionBoundary.test.ts` | Static AST and runtime Mongoose checks ensuring server code reads only `professionals` and `resumes` and never accesses private collections (`applications`, `jobPostings`, `coverLetters`, `companies`, or arbitrary collections) |
| `tests/server/publicPayloadIntegrity.test.ts` | Guards committed `public/data/portfolio.json` (strict field allowlist, visibility filters, sorting, and `MAX_WEBSITE_MAX_PROJECTS` upper bound), `public/robots.txt`, `public/site.webmanifest` icons, and `index.html` JSON-LD against privacy leaks or broken assets |
| `tests/server/generateBadges.test.ts` | Verifies Shields.io `tests.json` / `coverage.json` payload schemas, pass/fail formatting, and coverage color thresholds |
| `tests/server/verifyBundle.test.ts` | Verifies minified static chunk import parsing, cycle detection (`vendor-react <-> vendor-i18n`, 3-node cycles, self-loops), and missing asset detection |
| `tests/frontend/assets.test.ts` | Localized resume URL resolution (including `/v<number>/` Cloudinary paths), `%PDF-` magic-byte verification, `application/pdf` Blob normalization, `cache: 'no-store'` `/data/portfolio.json` refresh retries, `.env` fallbacks, and error alert store |
| `tests/frontend/contactAndJsonLd.test.ts` | Optional contact normalization (`missing`/`null`/whitespace), safe external `https://` URL building (rejecting empty/unsafe schemes), and runtime JSON-LD `sameAs`/`email` synchronization |
| `tests/frontend/date.test.ts` | Localized date ranges (`Present` / `Aujourd'hui` / `Atualmente`), newest-first timeline order, achievement year deduplication, education completion/expected labels, and `resolveEducationDisplayDate` with `null` `endDate` and omitted/`null` `courseworkEndDate` |
| `tests/frontend/formatText.test.tsx` | Pseudo-markdown emphasis (`*bold*`, `**italic**`) rendering and emphasis token splitting with zero leaked asterisks |
| `tests/frontend/themeAndFavicon.test.ts` | Live OS `prefers-color-scheme` sync, scoped `.theme-transitioning` toggles, `pll-theme-override` persistence/clearing, legacy `theme` cleanup, cross-tab `storage` sync, SVG data-URI favicon injection while preserving ICO/PNG fallbacks |
| `tests/frontend/textContrast.test.ts` | Contrast of at least 4.5:1 for red text on every surface it stands on in both themes, the unchanged brand red in the light theme, and no text left with `text-primary` |
| `tests/frontend/hooksAndComponents.test.tsx` | `usePortfolioData` `pt-br` key mirroring, `useDocumentLang`, `useKeyboardNavigation` (`Alt+1..6`, `Home`, `End`, `Ctrl+P` PDF print iframe, refresh retry, alert on failure, input guards), `HeroSection` resume download, failure alert, and minimal contact rendering, `ResumeDownloadAlert`, `CountryFlag` SVG mapping, `cn` utility |
| `tests/frontend/motionAndComponents.test.tsx` | Motion tokens (`src/lib/motion.ts`), `PageLoader`, `AnimatedSection`/`MaskedReveal`/`HairlineRule`, universal `DynamicIcon` SVG stroke measurement, `Header` (`IntersectionObserver` + mobile popover), `BackToTop`, `AboutSection`, `SkillsSection`, `EducationSection`, `ProjectsSection` (derived tech filters, spotlight, optional GitHub CTA), `ContactSection` (optional socials + live Paris time), `Footer`, `SkipToContent`, `ThemeToggle`, `LanguageSelector`, `KeyboardShortcutsHelp`, and `prefers-reduced-motion` branches |
| `tests/frontend/experienceSection.test.tsx` | Space between the cards of the experience timeline, none after the last one, cards clear of the line on both sides, and names for screen readers in EN/FR/PT-BR |
| `tests/frontend/cursor.test.ts` | The browser's own cursor everywhere, so that text shows the text cursor, except in the language menu |
| `tests/frontend/volunteeringBlock.test.tsx` | `VolunteeringBlock` on the experience timeline, with no, one, and several entries, newest-first order, ongoing entries, safe external links, optional and untranslated texts, titles in EN/FR/PT-BR, and heading levels inside `ExperienceSection` |
| `tests/frontend/i18nLocales.test.ts` | Strict key parity across `en`, `fr`, and `pt`, non-empty strings, placeholder consistency (`{centralesupelec}`, `{ufrgs}`), and French non-breaking space typography before `:` |

---

## Project Map

| Path | Role |
| :--- | :--- |
| `server/` | Build-time SSG fetcher (`fetch-db.js`), local Express API (`index.js`), MongoDB query & resume resolver (`portfolioData.js`), and payload sanitizer (`sanitizePortfolio.js`) |
| `src/config/assets.ts` | Cloudinary static image URLs, fixed `.env` fallback resume URLs, and shared PDF fetch/refresh/fallback helpers (`isValidHttpsUrl`, `resolveResumeUrl`, `fetchResumePdfBlob`, `fetchResumePdfWithFallback`, `loadResumePdf`) |
| `src/hooks/` | Shared hooks: theme store (`useTheme.ts`), portfolio query (`usePortfolioData.ts`), HTML `lang` sync (`useDocumentLang.ts`), and keyboard/print interception (`useKeyboardNavigation.ts`) |
| `src/lib/` | Class merging (`utils.ts`) and shared motion tokens/helpers (`motion.ts`) |
| `src/utils/` | Pseudo-markdown parser (`formatText.tsx`), localized date formatters and education/timeline helpers (`date.ts`), defensive optional contact URL resolver (`contact.ts`), runtime JSON-LD `sameAs` sync (`jsonLd.ts`), translation fallback with its `lang` (`localizedText.ts`), and live SVG favicon updater (`favicon.ts`) |
| `src/components/` | Page sections and UI primitives, including inline SVG flags (`CountryFlag.tsx`), keyboard shortcut modal (`KeyboardShortcutsHelp.tsx`), and accessible resume error notifications (`ResumeDownloadAlert.tsx`) |
| `src/i18n/` | `react-i18next` setup and static UI translation files (`locales/en.ts`, `fr.ts`, `pt.ts`) |
| `src/types/database.ts` | TypeScript interfaces for MongoDB collections (`professionals`, `resumes`, `coverLetters`), derived `publicResumes`, and the strict `PublicPortfolio` allowlist type consumed by `usePortfolioData` |
| `public/` | Static `data/portfolio.json`, SVG/ICO/PNG favicons and Home Screen icons, `site.webmanifest`, `robots.txt`, `sitemap.xml`, `CNAME` |
| `scripts/` | `ci-summary.mjs` (formats GitHub Actions Job Summaries), `generate-badges.mjs` (writes Shields.io endpoint JSON for the orphan `badges` branch), and `verify-bundle.mjs` (post-build static chunk cycle guard & V8 ESM boot smoke test) |
| `tests/` | Vitest server (`tests/server/`) and frontend (`tests/frontend/`) test suites + `tests/setup.ts` |
| `.github/workflows/` | Automated quality suite (`ci.yml`) and GitHub Pages SSG deployment (`deploy.yml`) |
| `tailwind.config.ts` | Theme tokens, brand colors, font families, and transitions |

<details>
<summary><strong>Deep Dive: Sanitization & Resume Resolution Pipeline</strong></summary>

1. `server/portfolioData.js` validates `PROFESSIONAL_ID` (24-character hex MongoDB `ObjectId`, no fallback to profile name), queries `professionals` by `_id`, and queries matching `resumes` documents where `metadata.templateUsed === "generalist_online_resume"` or legacy `metadata.targetRole === "Generalist Online Resume"`.
2. It selects the newest valid `https://` `finalOutput.pdfUrl` per normalized language (`en`, `fr`, `pt-br`), tie-breaking by `_id` timestamp when `generatedAt` matches.
3. During SSG builds (`server/fetch-db.js`), `filterReachablePublicResumes` sends HTTP `HEAD` checks and omits unreachable `401`/`403`/`404`/`410` URLs so the frontend falls back safely to `.env` (failing open on transient 5xx/timeouts).
4. `sanitizePublicPortfolio(doc, publicResumes)` in `server/sanitizePortfolio.js` deep-clones the document, filters `experiences`, `education`, `projects`, `volunteering`, and `achievements` to `metadata.showOnWebsite === true` and `focusAreas` to `metadata.isActive !== false`, applies a strict allowlist keeping only UI-rendered fields (dropping the profile's `_id`, `contact.phone`, `contact.website`, top-level `metadata`, `interests`, CV-only fields, and any unknown fields), and preserves only validated `publicResumes`.
5. `projects` are sorted by descending `metadata.priorityScore` and capped to the first `N` items using `resolveWebsiteMaxProjects(profile.metadata?.websiteMaxProjects)` from the raw database profile (whole number `1–50`, defaulting to `6` when missing or invalid) before serializing to `public/data/portfolio.json` or responding to `GET /api/portfolio`. Other sections are never capped.

</details>

### External Architecture Docs

Shared ecosystem documentation lives as symlinks in `docs/` so the portfolio, database, and resume automation share a single source of truth:

- **[Database Structure](docs/database-structure.md)** — Shared MongoDB schema maintained by Career Architect (this website reads only `professionals` and `resumes`, plus derived `publicResumes`).
- **[Cloudinary Asset Structure](docs/cloudinary-structure.md)** — Folder hierarchy and naming conventions for profile photos, OG images, resumes, and cover letters.

---

## Deployment & Environment

### Environment Split

| File | Tracked in Git? | Purpose |
| :--- | :---: | :--- |
| `.env` | Yes | Public Cloudinary URLs (`VITE_PROFILE_PHOTO_URL`, `VITE_OG_IMAGE_URL`), fallback resume URLs (`VITE_RESUME_EN_URL`, `VITE_RESUME_FR_URL`, `VITE_RESUME_PT_BR_URL`) used whenever MongoDB `publicResumes` omits a language or fails to load, and server-only `PROFESSIONAL_ID` (24-character hex `professionals._id`, no `VITE_` prefix) |
| `.env.local` | No (gitignored) | Private MongoDB credentials (`MONGODB_URI`, `MONGODB_USERNAME`, `MONGODB_PASSWORD`) for local development and manual `fetch-db` runs, plus an optional `PROFESSIONAL_ID` override when targeting another database |

### GitHub Pages, API-Triggered Rebuilds & Cloudflare
- **Secret configuration:** Configure the `MONGODB_URI` repository secret in GitHub so `.github/workflows/deploy.yml` can fetch and compile `public/data/portfolio.json` during builds.
- **External rebuilds (`workflow_dispatch`):** External automations (such as `ai-resume-agent`) can trigger a fresh SSG rebuild via the GitHub Actions dispatch API using a Fine-Grained PAT scoped strictly to `Actions: Read and write`, picking up newly published `generalist_online_resume` URLs from MongoDB without modifying `.env` or pushing Git commits.
- **Cloudflare caching:** Because the deployed output is pure static HTML/JS/CSS/JSON, Cloudflare caches the site cleanly with zero backend rules required.

---

## Maintenance Checklist

- Sync all locale files (`src/i18n/locales/*.ts`) when adding UI keys or languages (enforced automatically by `i18nLocales.test.ts`).
- Update Tailwind tokens (`tailwind.config.ts` / `src/index.css`) when changing brand colors.
- Regenerate Open Graph social images and mobile/fallback icons (`apple-touch-icon.png`, `icon-*.png`, `favicon-48x48.png`, `favicon.ico`) from `public/favicon.svg` whenever branding changes.
- Keep `KeyboardShortcutsHelp.tsx` aligned with actual keybindings in `useKeyboardNavigation.ts`.
- Keep in mind that the website experience section intentionally includes extra roles (e.g., Physics Tutor) omitted from the concise PDF CV.
- Run `npm run check` before pushing to catch lint, TypeScript, test, and coverage regressions locally.
