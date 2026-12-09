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
fallback to guide users to the official PDF. Static image URLs and fallback resume URLs are configured in `src/config/assets.ts` (via `.env`), static UI copy lives in `react-i18next` locale files, and all dynamic profile content (About, Experience, Education, Projects, Skills, Achievements, Interests) alongside active `generalist_online_resume` PDF URLs (`publicResumes`) is maintained in MongoDB and injected into the frontend using a **Build-Time Generation (SSG)** pattern. During the GitHub Actions build process (triggered either by pushes to `main` or externally via `workflow_dispatch`), the data is fetched, sanitized, and compiled into static JSON, allowing the entire site to be hosted statically and securely on GitHub Pages without requiring a live backend.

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

-   `server/` --- Node.js scripts for fetching MongoDB data during build (`fetch-db.js`), serving the development API (`index.js`), querying shared portfolio and `generalist_online_resume` records (`portfolioData.js`, database `portfolio`), and sanitizing public payloads (`sanitizePortfolio.js`). `fetch-db.js` and `index.js` attach `publicResumes: { en?, fr?, "pt-br"? }` from the newest valid `https://` `resumes` documents matching `metadata.templateUsed === "generalist_online_resume"` or legacy `metadata.targetRole === "Generalist Online Resume"` (with `fetch-db.js` verifying HTTP reachability so 401/403/404/410 URLs fall back to `.env`). `sanitizePublicPortfolio(doc, publicResumes)` preserves validated `publicResumes`, removes `contact.phone`, retains only `metadata.showOnWebsite === true` entries across `experiences`, `education`, `projects`, `volunteering`, `achievements`, and `interests`, and retains only `metadata.isActive !== false` entries in `focusAreas` before serializing `/data/portfolio.json` or responding to `GET /api/portfolio`.
-   `src/config/assets.ts` --- Static asset URLs and resume resolution helpers (`resolveResumeUrl`, `fetchResumePdfBlob`, `fetchResumePdfWithFallback`). Prefers MongoDB-sourced `portfolioData.publicResumes[normalizedLang]`, falls back to `.env` (`VITE_RESUME_EN_URL`, `VITE_RESUME_FR_URL`, `VITE_RESUME_PT_BR_URL`), and wraps fetched PDF bytes as an explicit `application/pdf` `Blob` so both Cloudinary `resource_type="raw"` (`/raw/upload/...pdf`) and legacy `/image/upload/...pdf` URLs work reliably.
-   `src/hooks/usePortfolioData.ts` --- React Query hook to fetch dynamic profile data.
-   `src/types/database.ts` --- TypeScript interfaces for the MongoDB document structure (plus the derived `publicResumes` field on `Professional`). `Projects` and `Education` display `briefDescription` on the website, `Experiences` display `detailedDescription` bullet items, and full details remain available for CV generation.
-   `src/hooks/` --- shared theme store (`useTheme.ts`), data fetching (`usePortfolioData.ts`), document language (`useDocumentLang.ts`), responsive masonry columns (`useColumns.ts`), and keyboard shortcuts / PDF print interception (`useKeyboardNavigation.ts`).
-   `src/utils/` --- pseudo-markdown emphasis parser (`formatText.tsx`), localized date formatters (`date.ts`), and live OS-synced SVG favicon updater (`favicon.ts`).
-   `src/i18n/` --- static translations and i18n config.
-   `tailwind.config.*` --- theming, custom colors, transitions.
-   `public/` --- favicons (`favicon.svg` with live OS-theme sync, multi-resolution dark-tile `favicon.ico`, and `favicon-48x48.png` fallback for older Safari/search crawlers), opaque `#101318` dark-tile mobile Home Screen PNGs (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`), `site.webmanifest`, `robots.txt`, `sitemap.xml`, and `data/portfolio.json`. (Active resumes are resolved from MongoDB `resumes` with `.env` fallbacks in `src/config/assets.ts`; profile photo and OG images are hosted on Cloudinary via `.env`.)
-   `.github/workflows/deploy.yml` --- GitHub Pages SSG build and deployment workflow triggered on pushes to `main` and via `workflow_dispatch` for API-driven redeployments.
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
-   Pressing `Ctrl+P` (`Cmd+P` on macOS) is intercepted by `useKeyboardNavigation.ts`, which resolves the localized PDF URL via `resolveResumeUrl` (`portfolioData.publicResumes` first, `.env` fallback second), fetches the PDF as an explicit `application/pdf` `Blob` via `fetchResumePdfWithFallback` (handling both Cloudinary `/raw/upload/...pdf` and legacy `/image/upload/...pdf` assets), and opens the browser print dialog directly for the PDF.
-   The print media rule in `src/index.css` preserves exact colors and configures A4 page margins.

> [!IMPORTANT]
> Verify `Ctrl+P` / `Cmd+P` PDF printing and the "Download CV" button whenever Cloudinary delivery settings or fallback resume URLs in `.env` change.

------------------------------------------------------------------------

## Deployment notes 📦

-   The frontend builds completely statically via `npm run build`.
-   The build process automatically runs `node server/fetch-db.js`, which connects to MongoDB (`portfolio` database), queries both `professionals` and active `generalist_online_resume` records from `resumes`, validates HTTP reachability for resolved resume URLs, passes the document through `server/sanitizePortfolio.js` (stripping `contact.phone`, `showOnWebsite: false` items, and inactive `focusAreas` while preserving validated `publicResumes`), and sorts `projects` by descending `priorityScore` before writing `public/data/portfolio.json`.
-   **GitHub Pages & API-Triggered Rebuilds**: `.github/workflows/deploy.yml` triggers on pushes to `main` and exposes `workflow_dispatch:`. External automations (such as `ai-resume-agent`) can trigger a fresh SSG rebuild and deploy via the GitHub Actions dispatch API using a Fine-Grained PAT scoped strictly to `Actions: Read and write`—picking up newly published `generalist_online_resume` URLs from MongoDB without editing `.env` or pushing Git commits. You MUST configure a repository secret named `MONGODB_URI` so the workflow can authenticate during the build step.
-   **Environment Variables**: The project uses two environment files:
    1.  `.env` (Public): Contains public Cloudinary image URLs (`VITE_PROFILE_PHOTO_URL`, `VITE_OG_IMAGE_URL`) and fallback resume URLs (`VITE_RESUME_EN_URL`, `VITE_RESUME_FR_URL`, `VITE_RESUME_PT_BR_URL`) used whenever MongoDB `publicResumes` omits a language or fails to load. This file **is committed to Git** so the GitHub Actions runner can access these public URLs during the frontend build.
    2.  `.env.local` (Private): Contains your sensitive database credentials (`MONGODB_URI`). This file is **ignored by Git** for security.
-   **Cloudflare**: Because the output is entirely static HTML/JS/JSON, it caches cleanly on Cloudflare. No backend configuration needed.

------------------------------------------------------------------------

## Quick reminders when editing 📝

-  ✅ Sync translations when adding new languages
-  ✅ Update Tailwind tokens when changing brand colors
-  ✅ Regenerate OG images and mobile/fallback icons (from `public/favicon.svg`) when updating branding
-  ✅ Keep the shortcuts modal aligned with actual shortcuts
-  ✅ Note: The website experience section contains extra roles (e.g., Physics Tutor) omitted from the short PDF CV.
