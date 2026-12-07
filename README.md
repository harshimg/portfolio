# Harsh Kumar — Portfolio

Live: **https://harshimg.pages.dev**

Static portfolio site with a Three.js hero. No build step, no npm dependencies — everything served lives in `public/`.

- Design base: [`DESIGN.md`](DESIGN.md) — the *maximeheckel.com* system from opendesignmd.com (MIT): near-black canvas, Instrument Serif + Inter, blue/cyan accents, hairline borders.
- 3D: custom GLSL noise-displaced iridescent blob, particle ring and starfield (`public/assets/js/hero.js`), CSS-3D skill sphere and tilt cards (`public/assets/js/main.js`).
- Three.js r160 is vendored in `public/assets/vendor/`, so there is no runtime CDN dependency.
- Respects `prefers-reduced-motion`; the page still works if WebGL is unavailable.

## Structure

```
public/
  index.html            page content (edit text/projects here)
  404.html              custom not-found page
  assets/css/style.css  design tokens + all styles
  assets/js/main.js     UI: loader, nav, reveals, counters, tilt, sphere, copy-email
  assets/js/hero.js     Three.js hero scene
  assets/vendor/        three.module.min.js
  _headers              Cloudflare Pages security + cache headers
  robots.txt, sitemap.xml, favicon.svg
```

## Run locally

```powershell
npx serve@14.2.4 -l 4321 public
```

## Deploy (Cloudflare Pages, free *.pages.dev URL)

```powershell
npx wrangler@4 pages deploy public --project-name harshimg --branch main
```

## Editing notes

- If you change the inline `<script type="importmap">` in `public/index.html`, update its `sha256-…` hash in the `Content-Security-Policy` line of `public/_headers`, or the 3D scene will be blocked in production.
- After changing CSS, JS or images, bump the `?v=` number on their URLs in `index.html` (and `hero.js?v=` in `main.js`) — assets are cached for an hour, so without it visitors may get the old file with the new page.
- Inline `style="…"` attributes are blocked by the CSP — put styles in `style.css`.
- The site URL (`https://harshimg.pages.dev/`) appears in `index.html` (canonical/OG/JSON-LD), `robots.txt` and `sitemap.xml`. Change all three if you add a custom domain later.
