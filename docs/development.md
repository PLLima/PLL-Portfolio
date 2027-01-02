# Development

How to run the website from its source code, change it, and check it. Read [Contributing](../CONTRIBUTING.md) for the rules that every change follows, and [Architecture](architecture.md) for how it is built.

- [Set up](#set-up)
- [Run it](#run-it)
- [Commands](#commands)
- [Checks before a commit](#checks-before-a-commit)
- [Tests and coverage](#tests-and-coverage)
- [What CI does](#what-ci-does)

## Set up

You need **Node.js 24** or newer.

```bash
git clone https://github.com/PLLima/PLL-Portfolio.git
cd PLL-Portfolio

npm install
npm install --prefix server
```

That is enough to build the site with the content that is stored in the repository. To read the content from MongoDB, create a file `.env.local` with one line:

```bash
MONGODB_URI="mongodb+srv://…"
```

Do not copy all of `.env.example` into it. Its placeholders would replace the real addresses of `.env`. [Deployment](deployment.md#environment-files) explains every setting.

## Run it

**With the stored content.** This needs no database:

```bash
npm run build:ci
npm run preview
```

**With live content from MongoDB.** Open two terminals. A change in the database shows after the page is reloaded:

```bash
node server/index.js     # the API, on port 5001
npm run dev              # the site, at http://localhost:8080
```

`npm run dev` alone shows an error page, because in development the site asks the API for its content.

## Commands

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Starts the site for development |
| `npm run fetch-db` | Reads MongoDB and writes `public/data/portfolio.json` |
| `npm run build` | Runs `fetch-db`, then builds and verifies the site |
| `npm run build:ci` | Builds and verifies the site with the stored content |
| `npm run preview` | Serves the built site |
| `npm run check` | Runs the linter, the type check, and the tests with coverage |
| `npm run lint`, `npm run typecheck` | Run one of these checks alone |
| `npm test`, `npm run test:watch` | Run the tests once, or after every change |
| `npm run test:coverage` | Runs the tests and enforces the coverage |
| `npm run verify:bundle` | Checks the files in `dist/`, as both build commands do |

`verify:bundle` fails when JavaScript files import each other in a circle, and when the built site does not start.

## Checks before a commit

```bash
npm run check
npm run build:ci
```

Both have to finish without an error or a warning.

## Tests and coverage

The tests run with Vitest. At least **95%** of the statements, branches, functions, and lines stay covered, in the files listed in `vitest.config.ts`.

**Server and build** (`tests/server/`)

| Suite | What it guards |
| :--- | :--- |
| `sanitizePortfolio` | Only the allowed fields are published, and hidden entries are left out |
| `portfolioData` | The profile, the newest resume of each language, and the limit for projects |
| `collectionBoundary` | The server reads no collection other than `professionals` and `resumes` |
| `publicPayloadIntegrity` | The stored content, the icons, `robots.txt`, and the data for search engines are complete and leak nothing |
| `generateBadges` | The content of the test and coverage badges |
| `verifyBundle` | Circles and missing files in a build are found |

**Interface** (`tests/frontend/`)

| Suite | What it guards |
| :--- | :--- |
| `motionAndComponents` | Every section, with and without reduced motion, and the shared motion helpers |
| `hooksAndComponents` | Keyboard shortcuts, printing, the download of the resume, and the flags |
| `experienceSection`, `volunteeringBlock` | The timeline: order, spacing, headings, links, and missing translations |
| `assets` | Sized Cloudinary image URLs and how a resume is found, checked, and replaced when its link fails |
| `themeAndFavicon` | The theme follows the system, other tabs, View Transition switches, and the visitor's choice |
| `contactAndJsonLd` | Missing contact data leaves no dead link |
| `date`, `formatText` | Dates in three languages, and bold and italic text |
| `i18nLocales` | The three languages share identical keys, `?lang=` query support, and manual language persistence |
| `textContrast` | Red text, pointer-glow card surfaces, and resting project tags stay at or above 4.5:1 in both themes |
| `cursor` | The browser chooses the cursor, except in the language menu |

## What CI does

[`ci.yml`](../.github/workflows/ci.yml) runs on every pull request, on every push to `main`, and by hand:

1. It runs the linter, the type check, the tests with coverage, and the build with the stored content.
2. It writes a report into the summary of the run, with the tests and the coverage of every file.
3. It keeps the full coverage report and the test results for 90 days, as `ci-test-reports`.
4. On `main`, it updates the numbers of the **Tests** and **Coverage** badges. They are stored in the `badges` branch, which has a single commit and never touches `main`.

[Deployment](deployment.md) describes the other workflow.
