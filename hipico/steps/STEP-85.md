# STEP-85: The website in pages

Ivana (17 Dec): the demo convinced Mara; now a fuller website. The home page stays as it is (the tour of the club), and each topic gets its own page that people can find on Google, share and land on.

## State on 18 Dec (read before building)
- The home page is still one page with sections: 01 Clases y precios, Qué hacemos, Competencias, Equipo, Caballos, Equinoterapia, Pensión, Familias, La app, Visítanos (`SECTIONS` in `routes.js`).
- STEP-84 prerenders the pages listed in `routes.js`. Every new page goes there, so it gets real HTML, metadata and a sitemap entry.
- The home's Equipo and Caballos sections stay as they are for now. STEP-86 and STEP-87 turn them into short teasers ("Conoce al equipo →", "Conoce a los caballos →") once their pages exist. So the "Quién te enseña" band below is done in those steps, not here.
- The nav today starts with CLASES, then the sections. Replace it with the page nav below only for pages that exist; until a page is built its item keeps pointing to the home section.

## Pages (ES · EN)
| Page | Spanish | English | Built in |
|---|---|---|---|
| Inicio | `/` | `/en` | as today, shorter (below) |
| Nosotros (the club + the team) | `/nosotros` | `/en/about` | STEP-86 |
| Caballos | `/caballos` | `/en/horses` | STEP-87 |
| One horse | `/caballos/<slug>` | `/en/horses/<slug>` | STEP-87 |
| Clases | `/clases` | `/en/riding-lessons` | STEP-88 |
| Competencias | `/competencias` | `/en/show-jumping` | STEP-88 |
| Pensión | `/pension` | `/en/horse-boarding` | STEP-88 |
| Equinoterapia | `/equinoterapia` | `/en/equine-therapy` | STEP-88 |
| Campamentos y Pony Friday | `/campamentos` | `/en/camps` | STEP-88 |
| Preguntas frecuentes | `/preguntas-frecuentes` | `/en/faq` | STEP-88 |
| Tienda | `/tienda` | `/en/shop` | exists |
| Visítanos | `/visitanos` | `/en/visit` | this step (the current section as a page) |

This step builds the frame: routes, nav, the shared page layout, the home's links. Pages of later steps show nothing until built (they are not in the nav or the sitemap until then).

## Shared inner-page layout
- A page header (not the full video hero): eyebrow, `h1`, one line, a wide photo or clip of the club, breadcrumbs ("Inicio › Caballos"), the same nav bar in its scrolled state.
- At the bottom of every inner page: a "next step" band (Agenda tu clase muestra · WhatsApp) and 3 links to related pages ("También te puede interesar"), then the footer with the course.
- Internal links in the text between pages (Clases ↔ Caballos ↔ Nosotros), with descriptive words, never "clic aquí".

## Nav
- Computer: CLASES · CABALLOS · NOSOTROS · COMPETENCIAS · PENSIÓN · TIENDA, then "App del club". A "Más" menu holds Equinoterapia, Campamentos, Preguntas frecuentes, Visítanos. Same sizes and hover levels as STEP-77.
- Phone menu: all pages in a list, grouped (El club · Actividades · Visítanos), plus the app.
- The active page underlined. The language switch goes to the same page in the other language.

## Home
- ("Quién te enseña" band: see the state note above; done in STEP-86/87.)
- Each home section ends with a "Ver más →" link to its page (Qué hacemos → Clases, Competencias, Pensión, Equinoterapia). New home band after Competencias: **"Quién te enseña"** — the team's three cards (STEP-86's card) + "Conoce al equipo →", and a row of 4 horses (STEP-87's card) + "Conoce a los caballos →".
- The one-page anchors keep working (`/#pension` scrolls as today) but the nav now points to pages.
- `OLD_PAGES` in `routes.js` stop redirecting `/caballos`, `/clases`, `/pension`, `/competencias`, `/equinoterapia` to sections once their page is built; `/eventos` → `/campamentos`, `/contacto` → `/visitanos`.

## Check
- Every page in the table that is built opens directly by its address (refresh works), in both languages, with the right nav item active.
- Breadcrumbs and the related-pages band on every inner page.
- `npm run check:seo` and `npm run check:hover` pass.
