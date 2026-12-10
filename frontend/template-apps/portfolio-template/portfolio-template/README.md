# Portfolio Template (React + Vite)

A dark, editorial portfolio template with a bold sans + light serif headline style and an iridescent ribbon hero.

## Quick start

```bash
npm install
npm run dev      # start dev server
npm run build    # production build in /dist
```

## Customise

- **Content:** edit `src/data.js` (name, intro, projects, skills, experience, socials).
- **Colours / fonts:** edit CSS variables at the top of `src/styles.css`.
- **Hero artwork:** `src/components/Ribbon.jsx` (SVG, swap gradients or paths).
- **Project images:** replace the `gradient` field in `data.js` with an `image` and update `Work.jsx` to render it.

## Deploy

Upload the `dist` folder to Netlify, Vercel, or GitHub Pages.
