# Deployment

How the website gets online, and which settings it needs. To run it on your computer, see [Development](development.md).

- [Environment files](#environment-files)
- [How a deployment works](#how-a-deployment-works)
- [Publish new content](#publish-new-content)
- [After changing the brand or the files](#after-changing-the-brand-or-the-files)

## Environment files

| File | In Git | What is in it |
| :--- | :---: | :--- |
| `.env` | Yes | Public addresses and the ID of the profile |
| `.env.local` | **No** | The access to MongoDB, for your computer only |

| Setting | File | What it is for |
| :--- | :--- | :--- |
| `PROFESSIONAL_ID` | `.env` | The `_id` of the profile to show, 24 hexadecimal characters. Without a valid one, the build stops. |
| `VITE_PROFILE_PHOTO_URL`, `VITE_OG_IMAGE_URL` | `.env` | The portrait, and the picture for shared links |
| `VITE_RESUME_EN_URL`, `VITE_RESUME_FR_URL`, `VITE_RESUME_PT_BR_URL` | `.env` | The resumes to use when the database has none, or its link fails |
| `MONGODB_URI` | `.env.local` | The connection to the database |
| `MONGODB_USERNAME`, `MONGODB_PASSWORD` | `.env.local` | A note of the account. The code reads only `MONGODB_URI`. |

`.env.local` wins over `.env`, so it can hold another `PROFESSIONAL_ID` for a test database.

> [!WARNING]
> Everything that begins with `VITE_` ends up in the public site. Never give a secret such a name.

## How a deployment works

[`deploy.yml`](../.github/workflows/deploy.yml) runs on every push to `main`, and when it is started by hand or by another program:

1. It reads the profile and the resumes from MongoDB, with the repository secret `MONGODB_URI`.
2. It removes [everything that is not public](architecture.md#what-is-published) and writes `public/data/portfolio.json`.
3. It builds the site and publishes it on GitHub Pages, behind Cloudflare.

The result is static files only. No server runs, and Cloudflare needs no rules of its own.

## Publish new content

A change in MongoDB appears after the next deployment. To start one without a commit:

- **By hand:** open **Actions**, choose the deployment, and run it.
- **From another program:** call the GitHub API for `workflow_dispatch`, as Career Architect does after it publishes a resume. Give its token access to this repository only, with *Actions: Read and write*.

The file `public/data/portfolio.json` in the repository is the content that CI and the local preview use. Refresh it with `npm run fetch-db`, and commit it.

## After changing the brand or the files

- **Colors or fonts:** change the tokens in `src/index.css`, and `tailwind.config.ts` when a name changes.
- **Logo:** change `public/favicon.svg`, and make the other icons in `public/` from it again: `favicon.ico`, `favicon-48x48.png`, `apple-touch-icon.png`, and `icon-*.png`.
- **Name, title, or description:** change them in `index.html`, and renew the picture for shared links.
- **Cloudinary settings or resume addresses:** try both the **Download CV** button and `Ctrl + P` in every language.
