# Dario Mongardini — portfolio

Live: https://mx101001.github.io/

A single-page portfolio for Dario Mongardini (`mx101001`): dark, typographic and built with plain HTML, CSS and vanilla JavaScript. There is no framework and no build step. Content is rendered from JSON files, sections are hash routes, and two interactive demos run directly in the browser.

## What is inside

| Route | Section | What it does |
|---|---|---|
| `#home` | Home | Oversized name, short statement and section links |
| `#projects` | Projects | Six project cards rendered from `data/projects.json`; open a card for details and links |
| `#lab` | Lab | Two canvas experiments: Conway's Game of Life and a pointer-reactive flow field |
| `#featured` | Featured | `ma-backtester` interactive preview in an iframe; manual windows and walk-forward mode |
| `#timeline` | Timeline | Dated milestones rendered from `data/timeline.json` with detail dialogs |
| `#notes` | Notes | Short notes from `data/notes.json`, opened in a dialog |
| `#contact` | Contact | Email link, copy-email button and a `mailto:` form (no backend) |

Extra standalone pages:

- `assets/featured.html` — interactive moving-average backtester with synthetic prices, costs, drawdown and walk-forward validation.
- `assets/sandbox.html` — hub for four browser-side project previews. Direct links:
  - `assets/sandbox.html?project=file-reader-mcp`
  - `assets/sandbox.html?project=task-api`
  - `assets/sandbox.html?project=gara-cavalli`
  - `assets/sandbox.html?project=wsl-gns3-switch`

## Structure

```text
.
├── index.html                      single-page shell, SEO meta, JSON-LD, all routes
├── css/
│   └── style.css                   design tokens, layout, responsive rules, modal
├── js/
│   └── main.js                     hash router, JSON rendering, lab canvases, modals, contact
├── data/
│   ├── projects.json               6 project entries
│   ├── timeline.json               7 milestone entries
│   └── notes.json                  3 note entries
├── assets/
│   ├── favicon.svg
│   ├── og-image.png                1200×630 social preview
│   ├── featured.html               standalone backtester preview
│   ├── sandbox.html                standalone project sandbox (query-string routing)
│   └── thumbs/                     800×500 SVG thumbnails for the six projects
├── scripts/
│   └── check_site.py               local/CI validation (files, JSON, links, IDs, scripts)
├── sitemap.xml
├── robots.txt
├── .nojekyll                       keeps GitHub Pages from running Jekyll
└── .github/workflows/validate.yml  runs validation on push and pull request
```

## Run locally

The JSON files are loaded with `fetch`, so serve the folder over HTTP instead of opening `index.html` from the file system:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Useful URLs:

- `http://localhost:8000/#projects`
- `http://localhost:8000/#featured`
- `http://localhost:8000/assets/sandbox.html?project=task-api`

Run the checks before pushing:

```bash
node --check js/main.js
python3 scripts/check_site.py
```

`scripts/check_site.py` validates required files, JSON shape and unique IDs, local asset links and thumbnails, route IDs, referenced DOM IDs, sitemap/robots basics, and uses Node (when available) to syntax-check `js/main.js` and the inline scripts in `assets/featured.html` and `assets/sandbox.html`.

## Editing content

All editable content lives in `data/`. Edit the JSON, reload the page, done.

### Projects — `data/projects.json`

Each object supports:

| Field | Type | Notes |
|---|---|---|
| `id` | string | unique slug; used for dialogs and DOM IDs |
| `index` | string | display number, e.g. `"01"` |
| `title` | string | card title |
| `kicker` | string | small category line, e.g. `"quant lab / python"` |
| `year` | string | display year |
| `summary` | string | one-line card text |
| `description` | string | longer paragraph in the detail dialog |
| `details` | string[] | bullet points in the dialog |
| `tags` | string[] | stack pills |
| `thumb` | string | path to image, e.g. `"assets/thumbs/my-project.svg"` |
| `thumb_alt` | string | alt text for the thumbnail |
| `demo_url` | string | `assets/...`, an external `https://...` URL, or a hash route such as `"#lab"` |
| `external` | boolean | `true` opens the live demo in a new tab |
| `repo_url` | string | repository URL |
| `repo_label` | string | label used in metadata/notes if needed |
| `featured` | boolean | optional highlight flag; the home page links to `#featured` separately |

To add a project:

1. Add a 800×500 thumbnail under `assets/thumbs/` (SVG, PNG or WebP).
2. Append a new object with a unique `id` to `data/projects.json`.
3. Use `"demo_url": "#lab"` to point at an existing route, or add the project to `assets/sandbox.html` (see below) and link `"assets/sandbox.html?project=your-id"`.
4. Run `python3 scripts/check_site.py`.

To remove a project, delete its object from the JSON and remove its thumbnail if no longer used.

### Timeline — `data/timeline.json`

Array of objects with:

- `id` (unique), `date` (display, e.g. `"11.26"`), `sort` (ISO date for `<time datetime>`), `place`, `role`
- `summary` (one line), `details` (string array for the dialog)
- `url` and `link_label` for the external link button

Entries are rendered in the order they appear in the file. Keep newest first.

### Notes — `data/notes.json`

Array of objects with:

- `id` (unique), `title`, `date` (display string), `excerpt` (card teaser)
- `body` (string array; each item becomes a paragraph in the dialog)
- `link` and `link_label` for the external link at the bottom of the note

### Adding a sandbox preview

`assets/sandbox.html` contains a small module registry inside its inline script: `PROJECTS`. Each entry has `num`, `kicker`, `title`, `summary`, `tags`, `repo` and a `render(container)` function. A render function may return a cleanup function (used by the horse race and the PowerShell simulator to clear timers). Add an entry to `PROJECTS` and a matching link in the top navigation, then update `data/projects.json`'s `demo_url` to `assets/sandbox.html?project=<id>`. The validation script checks that sandbox `project` query links match a known entry when it can find the `PROJECTS` keys.

### Changing the accent and visual tokens

The main site tokens are at the top of `css/style.css` in `:root` (`--accent`, `--bg`, `--fg`, fonts). The standalone preview pages are self-contained, so update their `--accent` values and hard-coded accent hex/rgb values in `assets/featured.html` and `assets/sandbox.html` as well if you change the accent. Also update `<meta name="theme-color">` if the background changes and regenerate `assets/og-image.png` if the branding changes.

## Deploy

The folder is a complete static site: no build command, no environment variables, no server runtime.

### GitHub Pages (current setup)

1. Push the contents of this repository to `main` (the repository is `mx101001.github.io`, so the site is served from the account root).
2. In **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Keep `.nojekyll` in the root so files and folders are served as-is.
4. The workflow in `.github/workflows/validate.yml` runs on every push and pull request. Fix any validation failure before expecting Pages to update.

### Netlify

- Import the repository in Netlify.
- Build command: leave empty.
- Publish directory: `.` (repository root).
- Deploy. No redirects are needed for hash routes. Query-string sandbox links (`assets/sandbox.html?project=...`) are served as static files.

### Vercel

- Import the repository in Vercel.
- Framework preset: **Other**.
- Build command: leave empty; output directory: `.`.
- Deploy.

### Any static host

Upload the repository root to any static file host or CDN. `index.html`, `css/`, `js/`, `data/`, `assets/`, `sitemap.xml` and `robots.txt` are all that are required at runtime. `scripts/` and `.github/` are only for development/CI.

### Custom domain checklist

If the site moves away from `https://mx101001.github.io/`, update the absolute URLs in:

- `index.html`: canonical, Open Graph/Twitter URLs and JSON-LD `url`
- `sitemap.xml`: `<loc>`
- `robots.txt`: `Sitemap:`
- `assets/og-image.png` text if the branding changes

## Previews and limits

- **Contact form**: opens the visitor's default mail client with a prefilled message to `dario.mongardini@gmail.com`. It does not send data to a server. The copy-email button uses the clipboard API when available and falls back to showing the address.
- **Lab canvases**: only animate while `#lab` is visible. The flow field respects `prefers-reduced-motion` and starts paused when motion is reduced. The Game of Life grid is keyboard-operable (arrow keys move the cursor and Space/Enter toggles a cell); the flow field's run/pause and reset controls are native buttons.
- **Featured backtester**: uses deterministic synthetic prices, not market data. Manual mode compares a fixed fast/slow moving-average crossover with buy-and-hold. Walk-forward mode rolls 504-session training windows into 126-session out-of-sample test windows, picks the best fast/slow pair per window, charges the configured cost per side and starts each test window flat. Costs are algorithmic only and the page is a teaching preview, not investment advice.
- **Sandbox**: all four previews are simulated in the browser. `task-api` keeps users and tasks in memory and resets on reload; `file-reader-mcp` uses a virtual file list; `gara-cavalli` uses timers and randomness for the race; `wsl-gns3-switch` only prints a simulated PowerShell transcript and never changes the visitor's machine.

## Accessibility, performance and SEO notes

- Semantic landmarks, skip link, visible focus rings, dialog focus return, labelled controls and `aria-live` status messages for async results.
- `prefers-reduced-motion` disables non-essential motion in the main site and preview pages; the race and switch finish instantly under reduced motion.
- No third-party JavaScript, no cookies, no analytics and no network calls beyond Google Fonts (with system fallbacks).
- `meta` description/OG/Twitter tags, canonical URL, JSON-LD `Person`, SVG favicon, `sitemap.xml` and `robots.txt` are included.

## Reference

The layout and interaction pattern (oversized lowercase hero, full-screen sections, hash routing) were inspired by [bleood.online](https://bleood.online/). No text, imagery or code was copied from that site; project facts, copy, visuals and code here are original to this portfolio.
