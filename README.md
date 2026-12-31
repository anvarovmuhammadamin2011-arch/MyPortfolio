# ANVAROV — Portfolio

React + Vite implementation of the ANVAROV personal portfolio.

## Run locally

Requires Node.js compatible with Vite 6 (Node 18+, preferably a supported LTS release).

```bash
npm ci
npm run dev
```

## Production

```bash
npm run build
npm run preview
```

Vite writes the production site to `dist/`. Deploy **that directory**, not the unbuilt source. The relative Vite base supports repository subpaths, including GitHub Pages. GitHub Pages must be separately configured to deploy the build.

## Structure

- `App.jsx` — React sections, language selection, project filters, intro and preview dialog
- `content.js` — three-language content and project metadata
- `motion.js` — unified wheel, scroll and pointer animation engine with lifecycle cleanup
- `styles.css` — responsive ivory/charcoal minimal theme, animations and reduced-motion styles
- `*.webp` — bundled portrait and project reference imagery

Project images are marked as design references, not verified original screenshots.
