# PLL — Personal Portfolio

[![CI](https://github.com/PLLima/PLL-Portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/PLLima/PLL-Portfolio/actions/workflows/ci.yml)
[![Deploy](https://github.com/PLLima/PLL-Portfolio/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/PLLima/PLL-Portfolio/actions/workflows/deploy.yml)
[![Tests](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FPLLima%2FPLL-Portfolio%2Fbadges%2Ftests.json)](https://github.com/PLLima/PLL-Portfolio/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FPLLima%2FPLL-Portfolio%2Fbadges%2Fcoverage.json)](https://github.com/PLLima/PLL-Portfolio/actions/workflows/ci.yml)
[![Website](https://img.shields.io/website?url=https%3A%2F%2Fpllima.com&label=pllima.com)](https://pllima.com)

**The website of Pedro Lubaszewski Lima, computer engineering student specializing in software and machine learning. See it at [pllima.com](https://pllima.com).**

Its content comes from a MongoDB database, in English, French, and Brazilian Portuguese. Each build reads the database, keeps only what is public, and publishes a static site, so no server runs behind it.

## What it does

**Shows a career** ([how it is built](docs/architecture.md))
- Presents experience, education, projects, skills, and volunteering, and filters the projects by technology.
- Follows the language of the browser (with `?lang=` links and saved manual choices) and the light or dark theme of the system.

**Gives the right resume** ([details](docs/architecture.md#resumes))
- Downloads the newest PDF in the visitor's language, and prints it with `Ctrl + P`.
- Finds another copy when a link no longer works.

**Works for everybody** ([details](docs/architecture.md#accessibility))
- Is built for WCAG 2.1 AA, and can be used with the keyboard alone. Press `?` on the site for the shortcuts.
- Keeps its animations still for visitors who prefer reduced motion.

**Keeps private data private** ([details](docs/architecture.md#what-is-published))
- Publishes only the fields on a fixed list. Anything new in the database stays private until it is added.

## Run it

You need Node.js 24 or newer. No database is necessary, because the repository has a copy of the public content.

```bash
git clone https://github.com/PLLima/PLL-Portfolio.git && cd PLL-Portfolio
npm install && npm install --prefix server
npm run build:ci && npm run preview
```

[Development](docs/development.md#run-it) says how to work on it with live content.

## Documentation

| Document | What it says |
| :--- | :--- |
| [Contributing](CONTRIBUTING.md) | The rules that every change follows |
| [Development](docs/development.md) | Setup, commands, checks, tests, and CI |
| [Architecture](docs/architecture.md) | How it is built, and why |
| [Deployment](docs/deployment.md) | Settings, publishing, and new content |
| [Corrections to the animations](docs/frontend-polish-backlog.md) | Open work on the interface, with causes and fixes |

## Built with

| Part | Technologies |
| :--- | :--- |
| Interface | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Framer Motion |
| Languages | `react-i18next` |
| Content | MongoDB, Mongoose, Cloudinary, TanStack Query, and Express in development |
| Quality | Vitest, Testing Library, ESLint |
| Hosting | GitHub Actions, GitHub Pages, Cloudflare |

The database is maintained with [Career Architect](https://github.com/PLLima/career-architect), which also writes the resumes.
