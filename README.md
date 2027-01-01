# avnish1505.github.io

My portfolio: https://avnish1505.github.io. Astro, fully static, hosted on GitHub Pages.

## The rule this site enforces

Every highlighted number is defined once, in `src/data/claims.ts`, together with where it came from: a line in a file at a
pinned commit, a commit, or a script that recomputes it. Four checks run before every build, so a wrong one stops the deploy.

| Check | What fails it |
|---|---|
| `npm run check:claims` | A number is not on the line it cites, or the detector code behind the live demos is not byte for byte the code on GitHub |
| `npm run check:architecture` | A part of an architecture diagram points at a file or line that is not there |
| `npm run check:model` | The browser's copy of the startup model gives a different answer from scikit-learn on any of 300 inputs, or its explanations differ from the shap library |
| `npm run check:links` | A link in the built site is dead |

`.github/workflows/check.yml` runs all four on every pull request and every Monday. `deploy.yml` runs the first three, then
builds and publishes `main`.

## Run it

```bash
npm install
npm run dev            # http://localhost:4321
npm run build          # output in dist/
npm run build:ci       # the checks, then the build
npm run check:links    # after a build
```

The checks need Node 22.18 or newer and a network connection.

## Add a build log

1. Copy `src/content/logs/_template.md` to a new file in the same folder. The file name becomes the address.
2. Fill in the title, date, project, summary and at least one source a reader can open.
3. Commit it. The list, the homepage and the sitemap pick it up.

## Where things live

| To change | Edit |
|---|---|
| Name, role, headline, description, links, "last updated" date | `src/site.config.ts` |
| Homepage | `src/pages/index.astro` |
| Case studies | `src/pages/work/*.astro`, and their order in `caseStudies` in `src/data/content.ts` |
| Papers, write-ups, smaller projects, skills, "Currently building" | `src/data/content.ts` |
| Architecture diagrams | `src/data/architecture.ts`, then `npm run pin:architecture` to find the line numbers |
| Any number | `src/data/claims.ts`, then `npm run check:claims` |
| Colours, type, spacing | `src/styles/global.css` |
| Logo | `public/favicon.svg`, then `npm run icons`, and raise `?v=` in `src/layouts/Base.astro` |
| Photo | `src/assets/avnish.jpg` (square) |
| Screenshots | `src/assets/shots/`. They are captures of the real apps |
| Link preview cards | `python scripts/og.py` (the numbers in it are copied from `claims.ts`) |
| Résumé | `resume/resume.html`, then `python scripts/resume.py`. It writes `public/resume.pdf` without a phone number. For a private copy, set `RESUME_PHONE` and pass an output path |

When a project moves on, update its claims, its case study and the résumé together, so they never disagree.

## The live demos

Nothing a visitor types leaves the page.

- **Code checkers** (the homepage and `/try/`). The Python in `src/vendor/` is copied unchanged from my repositories at the
  commits in `src/data/vendored.ts`. It runs on [Pyodide](https://github.com/pyodide/pyodide) (MPL-2.0), which is copied from
  `node_modules` at build time and served from this site.
- **Startup model** (`/playground/`). `scripts/derive/export_startup_model.py` writes the trees of the project's two production
  models to `public/data/`. Nothing is retrained. `src/scripts/startup-model.ts` runs them, with exact Shapley values.
- **Decision threshold** (`/playground/`). `scripts/derive/export_isic_scores.py` writes the saved test scores of both skin-lesion
  classifiers. It is the official ISIC 2018 test set: scores and labels only, no images or patient details.

Both playgrounds work out their opening answer at build time, so the page is complete before any script runs, and without one.

## Design

Dark by default, with a light theme. One typeface family, Geist, and its monospace for code. Two colours carry meaning: the accent
marks evidence and whatever held up, and red marks what turned out to be wrong. The one recurring element is a first result struck
out beside the one that survived.

Pages work without JavaScript, respect reduced motion, and load nothing from other sites.

## Deploy

This is a GitHub user site, so it deploys at the root. In Settings, Pages, the source is **GitHub Actions**. For a custom domain,
add `public/CNAME`, change `site` in `astro.config.mjs`, and set the domain in Settings, Pages.
