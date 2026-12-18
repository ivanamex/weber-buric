# STEP-86: Nosotros (the club and the team)

Ivana (17 Dec): the team lives on Nosotros. Each person has two photos; the card shows the second one on hover, **as the tour cards on Eco Tours do** (reference below).

## The card (shared with STEP-87's horses)
Reference: Eco Tours `src/components/TourCard.astro` + `.tcard` in `src/styles/global.css` (repo `ivanamex/eco-tours-adventure`). Rebuild it in this site's look, not a copy of its colors:
- A tall photo card (3:4, radius 22 px, `--card-shadow`), the photo filling it. Text sits on the photo over a scrim: olivewood fading up from the bottom (name in Archivo condensed 34 px, title in caps 12 px, the tagline in italic 16 px).
- **Hover / keyboard focus (computer, ≥ 768 px):** the card lifts 4 px with a deeper shadow; the second photo **cross-fades in over the first in 400 ms** (opacity only), both photos in one layer that scales to 1.04; the scrim deepens a little so the text stays crisp; a round corner arrow opens into a pill "Conócela →". Everything returns in 500 ms. A card with one photo only zooms (1.06), no invented second photo.
- **Phones:** no hover; the first photo only (the second isn't loaded), a tap opens the person's sheet.
- Reduced motion: instant swap, no zoom, no lift.
- Click / tap → a sheet with both photos side by side, name, title, line, disciplines (sage pills), years, bio. Empty fields are not shown.

## Page `/nosotros` · `/en/about`
1. **Header:** eyebrow "Nosotros", `h1` "Un club ecuestre en la selva de Paamul", one line, the paddock-herd clip.
2. **El club:** a 7-5 split: text about the club (from Mara's words in `data/club.md` when she sends them; until then the facts we already have: Paamul on the Riviera Maya, classes from 2 years old to advanced riders, show jumping, boarding, families) + a photo pair.
3. **Las cifras:** the four counters from `FIGURES`; a counter without a number is hidden (not "—").
4. **El equipo:** `h2` "Quién te enseña", one line, then the cards: owner first, then head instructor, instructors, the rest by `sort`. 3 across on a computer, 2 on a tablet, 1 on a phone with the next card peeking. Reads `public_site()` (STEP-83); demo shows the demo's five.
5. **Nuestros caballerangos:** `h2` "Quién cuida a los caballos", the grooms with a photo as the same cards (smaller, 4 across), each saying how many horses they look after and showing 3 of them as round photos; a groom without a photo is not shown.
6. **Nuestros caballos:** 4 horse cards (STEP-87) + "Conoce a los caballos →".
7. **Visítanos band** and the shared bottom of inner pages (STEP-85).

## SEO
- Title "Nosotros · Club ecuestre en Paamul, Riviera Maya · Hípico Riviera Maya"; description with Paamul, Playa del Carmen, instructors, clases de equitación.
- JSON-LD `Person` for each team member (name, jobTitle, image, worksFor the club).
- Each card's photos with real alt text ("Mara Wills en el podio de una competencia de salto").

## Check
- `/nosotros` and `/en/about`: three real cards (Mara, Ro, Emi) with their photo pairs from `data/team.md`; hover cross-fades to the second photo; tap on a phone opens the sheet.
- Demo shows five cards.
- `npm run check:seo` and `npm run check:hover` pass.
