# Portfolio

Dmytro Tykhokhod's UI/UX portfolio: https://tykhokhod-dmytro.github.io/uiuxportfolio/

Built with [Astro](https://astro.build). Every push to `main` builds the site and publishes it to GitHub Pages (`.github/workflows/deploy.yml`).

## Run locally

```bash
npm install
npm run dev        # http://localhost:4321/uiuxportfolio/
npm run build      # static site in dist/
```

## Adding a project

One file per project in `src/content/projects/`. Its fields are described in `src/content.config.ts`.

- **Card only** (opens an external link): a `.md` file with front matter and no body, plus `link` and `linkLabel`.
- **Opens in the viewer** (pictures or a video shown over the home page, no page of its own): a `.md` file with `gallery` (list of `{ src, alt }`) or `video` (YouTube id). `link` + `linkLabel` become the "see the original" link inside the viewer.
- **Case study** (its own page at `/work/<file name>/`): an `.mdx` file with a body. Images go in `src/assets/projects/<name>/` and are imported at the top of the file.

Case study building blocks, in `src/components/case/`:

| Component | Use |
|---|---|
| `Figure` | One image. `size="text" \| "wide" \| "full"`, optional `caption`. |
| `Gallery` | Images side by side (`columns` 2–4), e.g. mobile screens. |
| `Video` | Silent looping clip (imported `.mp4`), stops for reduced motion. |
| `Embed` | A live page in a browser frame, with an "Open full screen" link. |
| `Points` | Short titled points in a grid: challenges, decisions, outcomes. |
| `Stack` | A long page shown section by section, flush, in a browser frame. |
| `TypeSpecimen` | Typefaces as large specimens with their size scale (loads the fonts from Google Fonts). |
| `ColorTokens` | Colour or gradient tokens as swatches with their values. |
| `ComponentBoard` | Components on a shared dark board, one labelled cell each, at real size. |

`##` headings become numbered chapters and the contents list on wide screens.

## Screenshots and clips

`tools/capture.mjs` drives the installed Chrome to take screenshots and record short clips of any page (needs `ffmpeg` for clips). Shot lists live in `tools/shots/`:

```bash
npm run dev
node tools/capture.mjs tools/shots/sand-tournament.json
```

## Static pages

`public/` is served as is: the Silpo prototype (`gamification/silpo-mcp/`) and the tournament demo (`demos/sand-tournament/`, running on `mock.js` instead of the game server).
