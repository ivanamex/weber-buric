# STEP-83G: Clases y precios right after the hero

Ivana, 18 Dec: today "Ver clases y precios" lands on Qué hacemos, and the prices hide behind a click (Clases card → lightbox). On the home page the classes, the prices and how to book must be visible straight away, each with one line of explanation.

## Decision
- Keep the one long page.
- A new section **Clases y precios** goes directly under the hero, as section 01; the others move down one number.
- STEP-85 later gives it its own page (`/clases`) for SEO. The section stays on the home page.

## The section (`site/Prices.jsx`, data from `public_site()` + `PACKS` / singles of STEP-83E)
Title "Clases y precios" + one line: "De principiante a avanzado, desde los 2 años. Sin costo de inscripción en paquetes."

Three columns on a computer (stacked on phones), each a card:
1. **Plan mensual**:
   - 4 · 8 · 12 rows: "1 por semana · $3,200/mes", "2 por semana · $5,500/mes", "3 por semana · $7,900/mes". 12 is tagged "Más popular".
   - Line: "+ inscripción anual $2,500. Eliges día y hora en la app."
   - Button **Inscribirme** → the Clases lightbox on Plan mensual with that plan chosen. Tapping a row picks it.
2. **Paquetes**:
   - 5 · 10 · 15 · 20 rows with Mara's lines ("$900 por clase", …) and the price.
   - Line: "Sin inscripción ni horario fijo. Lo comparte la familia, válido 6 meses."
   - Button **Lo quiero** → the lightbox on Paquetes with that package.
3. **Clases individuales**:
   - Muestra $250 (15–20 min, "Ideal para empezar"), Suelta $950, Experiencia de iniciación $1,250 (1 h), Privada $1,600 (1 h).
   - Button **Agenda tu clase muestra** → the lightbox on that tab, Muestra chosen.

Under the three cards, one row: **WhatsApp** · **Llamar** (`tel:`) · "Escríbenos" (contact form).
Cards use the site's warm-white cards, our plan icons and accents. No "Mejor precio".

## Wiring
- Hero "Ver clases y precios" → `#clases` (`#classes` in EN).
- Nav: **CLASES** first (before Qué hacemos).
- The Qué hacemos "Clases" card still opens the lightbox.
- `Enroll` accepts an initial `{ tab, plan | pack | single }`.

## Check
- 1440×900: the three cards are visible in one screen after scrolling past the hero.
- 390×844 stacked.
- ES/EN, build, `check:hover`.
