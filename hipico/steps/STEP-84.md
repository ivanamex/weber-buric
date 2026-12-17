# STEP-84: SEO base (every page real HTML)

Ivana (17 Dec): the website grows into several pages, and SEO comes first, always. Today the site is a React app: Google and WhatsApp previews get one empty `index.html` for every address, with the title changed later by script. Every public page must arrive as finished HTML with its own title, description and content.

## Prerender every public page
- Build the website pages to static HTML at build time (Vite SSR build of the site + a prerender script, or `vite-react-ssg`; pick whichever keeps the current React Router routes). The browser then hydrates as today. `/app`, `/demo`, `/vista`, `/descargar` stay client-only.
- Routes come from one list in `src/site/routes.js` (both languages), so a new page is added in one place and is prerendered, in the sitemap and in the nav at once.
- Data the pages read from the database (prices, horses, team, events, shop) is fetched once at build and written into the HTML; the browser refreshes it after load as now. A failed fetch builds with the last good copy, never an empty page.
- Code that touches `window`/`document` at import time is moved into effects so the server render doesn't crash.

## Each page's head
- Own `<title>` (≤ 60 characters, the main search phrase first, "· Hípico Riviera Maya" last) and `meta description` (140–160 characters), both in `routes.js` per language.
- `canonical`, `hreflang` es-MX / en / x-default between the two languages, Open Graph + Twitter card with a page image 1200×630 (made at build from the page's main photo with `sharp`).
- One `h1` per page; headings in order; every image with width, height, Spanish/English `alt` that describes it (the horse's name and coat, the rider's discipline).
- Structured data (JSON-LD): `SportsActivityLocation` for the club on every page (name, address from `CONTACT`, geo, phone, opening hours when Mara gives them, logo, photos, `sameAs` Instagram/Facebook); `BreadcrumbList` on inner pages; `Person` on team cards; `FAQPage` on the FAQ page; `Product` + `Offer` on shop products already in stock. Fields we don't have are left out, never filled with guesses.

## Files
- `sitemap.xml` (both languages, `lastmod` from the build, `xhtml:link` alternates) and `robots.txt` generated at build.
- **Indexing switch:** while the site lives on `hipico-riviera-maya.vercel.app` (demo with placeholder photos, the club's old site still on its domain) every page carries `noindex` and `robots.txt` disallows all. `SITE_URL` + `SITE_INDEX=1` in Vercel turn it on the day the domain moves; canonicals and the sitemap use `SITE_URL`.
- 404 page: a real one (status 404, links to the main pages) instead of redirecting every unknown address to `/`. Old addresses keep their redirects (301 in `vercel.json`, not in React).

## Speed (part of SEO)
- Images in WebP with `srcset` sizes, the first photo of each page `fetchpriority="high"`, the rest lazy. Fonts preloaded. Hero video not loaded on phones on slow connections (poster only).
- Targets on a phone (Lighthouse, mobile): SEO 100, Accessibility ≥ 95, Performance ≥ 85, LCP < 2.5 s, CLS < 0.1.

## Check
- `npm run build` then open `dist/` files: every public route has its own HTML with text in it, its title, description, canonical, hreflang and JSON-LD (Google's Rich Results test on two pages).
- Disable JavaScript in the browser: the pages still read.
- A WhatsApp link to an inner page shows that page's own title and image.
- `npm run check:seo` (new script): fails if a route lacks a title, description, h1, canonical, alt text, or if two pages share a title.
- `npm run check:hover` passes.
