# STEP-94: Menu links land on the section title

Ivana, 18 Dec: clicking Caballos, Nosotros (equipo), etc. lands past the section title, on the images. Every anchor must stop on the title.

## Likely cause (check first)
- `SiteLayout.jsx` scrolls to the `<section>` with `scrollIntoView({ block: 'start' })` (only `.sec` has `scroll-margin-top: var(--bar-h)`).
- Lazy images, the film strip and the gallery above load *after* the jump and push the page down, so you end up below the title.

## Do
- Scroll to the section's **title** (its `h2` / `aria-labelledby` target), not the section box. The title sits 24 px under the menu (`scroll-margin-top: calc(var(--bar-h) + 24px)` on every section title).
- Re-align once after the layout settles: if images above finish loading within ~1.5 s and the title moved, correct the position. Stop if the user scrolls meanwhile.
- Reserve space for everything above the fold of each section (width/height on images, fixed heights on the film strip and the gallery), so nothing shifts.
- Same for links from other pages (e.g. `/#caballos` from the blog footer) and the ES/EN switch that keeps the section.

## Check
- Click every menu and footer link (Clases, Caballos, Nosotros, Competencias, Pensión, Equinoterapia, Visítanos) at 1440 and 390 px, from the top and from the bottom of the page, and from /blog. The title is always visible just under the menu.
- `check:hover`.
