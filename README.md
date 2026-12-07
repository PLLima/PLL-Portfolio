# PLL – Personal Portfolio 🎯

*A production-ready portfolio website showcasing Pedro Lubaszewski Lima
– Software & Machine Learning Engineer.*

------------------------------------------------------------------------

## Table of contents

-   [Project overview](#project-overview)
-   [Key features ✨](#key-features-)
-   [Tech stack 🧰](#tech-stack-)
-   [Quick start 🚀](#quick-start-)
-   [Important files and where to edit things 🗂️](#important-files-and-where-to-edit-things-%EF%B8%8F)
-   [Design and theming notes 🎨](#design-and-theming-notes-)
-   [Accessibility and keyboard navigation ♿️⌨️](#accessibility-and-keyboard-navigation-%EF%B8%8F%EF%B8%8F)
-   [SEO and social sharing 🔎📣](#seo-and-social-sharing-)
-   [Print / PDF optimization 🖨️](#print--pdf-optimization-%EF%B8%8F)
-   [Deployment notes 📦](#deployment-notes-)
-   [Quick reminders when editing 📝](#quick-reminders-when-editing-)

------------------------------------------------------------------------

## Project overview

This repository contains a production-ready personal portfolio website
built to present a professional brand online, currently targeted towards tech-finance, software engineering, and machine learning roles. The site is built with React +
TypeScript and optimized for performance, responsivity, accessibility (WCAG
2.1 AA), multilingual experience (Portuguese, English, French), and SEO/social
sharing (Open Graph, Twitter Card, JSON-LD). Key features include a dual
light/dark theme (accent color #A52834) with live OS theme and SVG favicon synchronization, typewriter effects, and
micro-interactions, Framer Motion animations with prefers-reduced-motion
support, a keyboard shortcut system (Alt+1..6, ?, Ctrl+P to print CV PDF), and a print warning
fallback to guide users to the official PDF. Static asset URLs are configured in `src/config/assets.ts` (via `.env`), static UI copy lives in `react-i18next` locale files, and all dynamic profile content (About, Experience, Education, Projects, Skills, Achievements, Interests) is maintained in MongoDB and injected into the frontend using a **Build-Time Generation (SSG)** pattern. During the GitHub Actions build process, the data is fetched, sanitized, and compiled into static JSON, allowing the entire site to be hosted statically and securely on GitHub Pages without requiring a live backend.

------------------------------------------------------------------------

## Key features ✨

-   **Internationalization**: Browser language detection + manual
    selector (PT-BR, EN, FR). Dynamic resume download per language.
-   **Dual-theme**: Live Light / Dark theme synced automatically with OS
    `prefers-color-scheme` (including live SVG tab favicon updates without page
    reload, `<meta name="color-scheme">`, live `<meta name="theme-color">`
    syncing for browser chrome, and opaque `#101318` dark-tile PNG/ICO icons +
    `site.webmanifest` for iOS/Android Add to Home Screen and older Safari),
    pre-paint FOUC prevention, and a manual override toggle. Accent color:
    **Mexican Red --- `#A52834`**.
-   **Animations**: Framer Motion scroll-triggered animations, parallax
    hero, typewriter effect, reduced-motion support.
-   **Accessibility**: Skip-to-content, semantic markup, ARIA
    attributes, strong keyboard navigation, focus indicators.
-   **Keyboard shortcuts**: Alt+1..6 to jump to sections, Home/End, `?`
    or `/` to open help modal, Escape to close.
-   **SEO / Social**: OG & Twitter meta tags, JSON-LD person schema,
    canonical url, multilingual sitemap.
-   **Print / PDF handling**: Intercepts `Ctrl+P` / `Cmd+P` to print the
    localized PDF CV directly, while replacing native webpage printing with
    a notice pointing to the downloadable PDF CV.

------------------------------------------------------------------------

## Tech stack 🧰

-   **Framework:** React 18 + TypeScript
-   **Build:** Vite
-   **Styling:** TailwindCSS
-   **Components:** shadcn/ui + Radix UI
-   **Animations:** Framer Motion
-   **I18n:** react-i18next + i18next-browser-languagedetector
-   **Backend (Build-Time):** Node.js, Express (Dev only), MongoDB (Mongoose)
-   **State/Data Fetching:** React Query (SSG mode)
-   **Other:** Custom hooks (theme, language, keyboard nav)

------------------------------------------------------------------------

## Quick start 🚀
> [!IMPORTANT]
> These commands assume `npm`. If you use `pnpm` or `yarn` replace commands accordingly.

### Install

```bash
npm install
npm install --prefix server
```

### Run the application in Development (Live DB Fetching)

To edit your database and see live updates locally, you can run the Express API alongside the Vite dev server. Open two separate terminal windows:

**Terminal 1 (Backend API):**
```bash
node server/index.js
```

**Terminal 2 (Frontend Client):**
```bash
npm run dev
```

### Build for production

```
npm run build
```

### Preview production build locally

```
npm run preview
```

### Lint

```bash
npm run lint
```

------------------------------------------------------------------------

## Important files and where to edit things 🗂️

> [!NOTE]
> Quick map to help you remember where to change common items later.

-   `server/` --- Node.js scripts for fetching MongoDB data during build (`fetch-db.js`), serving the development API (`index.js`), and sanitizing public payloads (`sanitizePortfolio.js`). `sanitizePublicPortfolio(doc)` removes `contact.phone`, retains only `metadata.showOnWebsite === true` entries across `experiences`, `education`, `projects`, `volunteering`, `achievements`, and `interests`, and retains only `metadata.isActive !== false` entries in `focusAreas` before serializing `/data/portfolio.json` or responding to `GET /api/portfolio`.
-   `src/hooks/usePortfolioData.ts` --- React Query hook to fetch dynamic profile data.
-   `src/types/database.ts` --- TypeScript interfaces for the MongoDB document structure. `Projects` and `Education` display `briefDescription` on the website, `Experiences` display `detailedDescription` bullet items, and full details remain available for CV generation.
-   `src/hooks/` --- shared theme store (`useTheme.ts`), data fetching (`usePortfolioData.ts`), document language (`useDocumentLang.ts`), responsive masonry columns (`useColumns.ts`), and keyboard shortcuts / PDF print interception (`useKeyboardNavigation.ts`).
-   `src/utils/` --- pseudo-markdown emphasis parser (`formatText.tsx`), localized date formatters (`date.ts`), and live OS-synced SVG favicon updater (`favicon.ts`).
-   `src/i18n/` --- static translations and i18n config.
-   `tailwind.config.*` --- theming, custom colors, transitions.
-   `public/` --- favicons (`favicon.svg` with live OS-theme sync, multi-resolution dark-tile `favicon.ico`, and `favicon-48x48.png` fallback for older Safari/search crawlers), opaque `#101318` dark-tile mobile Home Screen PNGs (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`), `site.webmanifest`, `robots.txt`, `sitemap.xml`, and `data/portfolio.json`. (Resumes, profile photo, and OG images are hosted on Cloudinary, configured via `.env` and `src/config/assets.ts`.)
-   `src/components/` --- UI sections and reusable components (including `CountryFlag.tsx`, which renders inline SVG country flags instead of OS emoji fonts so flags display identically on Windows Chromium browsers, Linux, macOS, mobile, and TVs).

------------------------------------------------------------------------

## Documentation 📚

To maintain a single source of truth across the ecosystem, detailed documentation regarding our data and asset architecture is stored as symlinks in the `docs/` folder, pointing directly to the global database.

- **[Database Structure 🗄️](docs/database-structure.md)**: Detailed schema for our MongoDB collections (`professionals`, `resumes`, `coverLetters`).
- **[Cloudinary Asset Structure ☁️](docs/cloudinary-structure.md)**: Standardized folder patterns for static assets like profile pictures, OG images, and localized resumes/cover letters.

------------------------------------------------------------------------

## Design and theming notes 🎨

-   Accent color: **Mexican Red `#A52834`**
-   Typography: *Playfair Display* (titles) & *Source Sans 3* (body)
-   Motion: Framer Motion with reduced-motion fallbacks
-   Hero: Parallax + typewriter headline

------------------------------------------------------------------------

## Accessibility and keyboard navigation ♿️⌨️

-   Skip-to-content
-   Semantic HTML structure
-   ARIA enhancements
-   Strong focus rings
-   Keyboard shortcuts with discoverability modal

------------------------------------------------------------------------

## SEO and social sharing 🔎📣

-   OG/Twitter meta tags
-   JSON-LD `Person` schema (uses `contact@pllima.com` and metropolitan Paris area; omits phone numbers)
-   Canonical tags
-   Multilingual sitemap and `robots.txt` (PDF indexing disabled for privacy)
-   External Cloudinary resume PDF links carry `rel="nofollow noopener noreferrer"` to reduce crawler indexing of raw PDF assets

> [!IMPORTANT]
> When changing meta content, update `index.html` and the Open Graph image; regenerate the social image if needed.

------------------------------------------------------------------------

## Print / PDF optimization 🖨️

-   Native browser printing hides the webpage (`print:hidden`) and displays a full-page notice (`#print-warning`) directing visitors to download the localized PDF CV.
-   Pressing `Ctrl+P` (`Cmd+P` on macOS) is intercepted by `useKeyboardNavigation.ts` to fetch the localized Cloudinary PDF CV as a blob and open the browser print dialog directly for the PDF.
-   The print media rule in `src/index.css` preserves exact colors and configures A4 page margins.

> [!IMPORTANT]
> Verify `Ctrl+P` / `Cmd+P` PDF printing and the "Download CV" button whenever Cloudinary resume URLs change in `.env`.

------------------------------------------------------------------------

## Deployment notes 📦

-   The frontend builds completely statically via `npm run build`.
-   The build process automatically runs `node server/fetch-db.js`, which passes the MongoDB document through `server/sanitizePortfolio.js` (stripping `contact.phone`, `showOnWebsite: false` items, and inactive `focusAreas`) and sorts `projects` by descending `priorityScore` before writing `public/data/portfolio.json`.
-   **GitHub Pages**: Fully supported! You MUST add a repository secret named `MONGODB_URI` so the GitHub Action can authenticate during the build step.
-   **Environment Variables**: The project uses two environment files:
    1.  `.env` (Public): Contains your Cloudinary asset URLs (`VITE_PROFILE_PHOTO_URL`, etc.). This file **is committed to Git** so the GitHub Actions runner can access these public URLs during the frontend build.
    2.  `.env.local` (Private): Contains your sensitive database credentials (`MONGODB_URI`). This file is **ignored by Git** for security.
-   **Cloudflare**: Because the output is entirely static HTML/JS/JSON, it caches perfectly on Cloudflare. No backend configuration needed.

------------------------------------------------------------------------

## Quick reminders when editing 📝

-  ✅ Sync translations when adding new languages
-  ✅ Update Tailwind tokens when changing brand colors
-  ✅ Regenerate OG images and mobile/fallback icons (from `public/favicon.svg`) when updating branding
-  ✅ Keep the shortcuts modal aligned with actual shortcuts
-  ✅ Note: The website experience section contains extra roles (e.g., Physics Tutor) omitted from the short PDF CV.
