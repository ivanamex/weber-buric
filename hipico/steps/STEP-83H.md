# STEP-83H: Hero without the scene chips

The hero's three pills (Saltos · Caballos · Niños) only show which clip is playing, but they look like buttons or tabs and suggest something will open (Ivana, 18 Dec).
- Remove them. The clips keep cross-fading on their own.
- Nothing else on the hero changes.
- Remove the `site.hero.scenes.*` strings and the chip CSS.
- Check: build, `check:hover`.

## Hovers that read as hovers (Ivana, 18 Dec, screenshot of Qué hacemos)
On her touch-screen laptop, the four photo cards (Clases · Competencias · Pensión · Estimulación temprana) and the four boxes below them show no visible hover.
- The `any-hover` fix (0e189aa) may not have been live yet when she checked. First confirm on the live build: tell her to open it in a fresh incognito window.
- **Photo cards (`.scard`):** today's hover is only a slow 4 % photo zoom and a turning "+", which is too subtle and is lost when Windows "Animation effects" is off. Make it clear without relying on motion:
  - the card lifts 4 px with the deeper card shadow;
  - the dark gradient lightens;
  - a "Ver más →" label fades in under the text;
  - a 2 px mustard ring appears.
  - The zoom stays as an extra.
  - With reduced motion: the ring, shadow and label only.
- **Boxes (`.sbox`):** keep the color tint, and make sure it also applies with reduced motion. Today reduced motion removes the lift; the color change must stay.
- Same treatment for the Clases y precios rows (`.prow`) and cards (`.pcol` buttons).
- Check with Playwright in three setups: hover with a mouse; `reducedMotion: 'reduce'`; and `hasTouch` together with a mouse. `check:hover` must stay clean.

## Caballos on the website: no tag filter (Ivana, 18 Dec)
- Remove the tag chips (Escuela · Privado · En renta · En venta) next to the horse search in `Herd` (`site/ClubProfiles.jsx`). What stays: the search and the A–Z bar.
- The horse's own tags still show on its card and in its sheet, so visitors see there whether it is Escuela, Privado, En renta or En venta.
- Dirección keeps its tag filters: they are for management.

## Just "Mara" (Ivana, 18 Dec)
- Show her as **Mara** everywhere: the website's Equipo, the Dirección panel, the families' Equipo, the demo, and any text or JSON-LD that says "Mara Wills".
- Migration: `update instructors set name = 'Mara' where name = 'Mara Wills'`.
- Demo seed: `name: 'Mara'`, with a seed version bump.
- `data/team.md` gets the same change.
- Photo file names (`mara-wills*.webp`) stay as they are; nobody sees them.

## Renta de caballo window like the Clases window (Ivana, 18 Dec, screenshot)
Today it uses the large lightbox: a huge photo, a 64 px title, long single rows. It should match the Clases lightbox.
- **Size:** use the `ssheet2--classes` size. The photo is the narrower 1fr column (2fr text), as in Clases at ≤ 900 px tall.
- **Title:** 40–48 px, with the intro line beside or under it in body size.
- **Qué incluye:**
  - a compact 2-column grid of ✓ items, 14–15 px, with no rule between rows;
  - the long medicine line shortened to "Medicina preventiva (vacunas, Coggins, dientes, desparasitación, 2 consultas)".
- **Qué no incluye:** the same compact list with ✗ items, in one column.
- **Rental types:** three option cards like the plan cards (accent bar, icon, name, one line, price):
  - Renta completa · "Según el caballo";
  - Media renta · $13,500/mes · 6 meses mín.;
  - Renta parcial · $10,500/mes · 4 meses mín.
- **Footer:** the same sticky footer as Clases ("Elegiste … · price" + **Quiero rentar** → the contact form prefilled with the chosen type).
- **No scroll inside the panel:** at 1440×900 and 1280×720; at 390×844 it stacks.
- Reuse the Clases lightbox's classes (`eplan`, `esum`, `efoot`) instead of new styles.

## Nati in Equipo (Ivana, 18 Dec)
- Photo: `public/img/team/club/nati.webp`, cropped from Ivana's screenshot (600×800, the jump over the green dragon fence). Swap it for the original when she sends it.
- Migration: add an `instructors` row if missing, with these values:
  - `name 'Nati'` (one T), `role 'instructor'`, `public true`, `sort 3` (after Emi);
  - `title_es 'Instructora'`, `title_en 'Instructor'`;
  - `tagline_es 'Joven, pero ya es una amazona estelar: compite y gana.'`, `tagline_en 'Young, but already a stellar rider: she competes and wins.'`;
  - `photo '/img/team/club/nati.webp'`.
- Demo seed: same person (seed version bump).
- `data/team.md`: add her.
- Name no competitions until Ivana gives them.
