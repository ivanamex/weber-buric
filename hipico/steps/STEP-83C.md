# STEP-83C: Equipo y caballos on the website, round 2

Ivana (17 Dec, night), after STEP-83B. Website only, plus the data fixes it needs.

## 1. Nav
- Add **EQUIPO** and **CABALLOS** to the website nav (computer and phone menu), both scrolling to their home sections (`#equipo` / `#team`, `#caballos` / `#horses`, in `routes.js` `SECTIONS` with rail numbers). Keep the nav on one line from 1180 px (STEP-77 sizes); if it no longer fits, move Equinoterapia into a "Más ▾" menu.

## 2. Caballos as a grid
- Replace the horizontal strip with a **grid**: 4 across on a computer, 3 on a tablet, 2 on a phone; first 12, then "Ver todos los caballos (N)" opens the rest in place.
- Above it, one row: the `HorsePicker` ("Busca un caballo…") and an **A–Z letter bar** (only letters that have a horse are active; tap a letter → the grid shows the horses starting with it; "Todos" resets). On phones the letters scroll sideways.
- Tag filter chips stay (Escuela · Privados · En renta · En venta) next to the letters, only those with horses.

## 3. No random photos on a named horse
- Remove the `samples` placeholders in `site/ClubProfiles.jsx` (club photos used as horse photos). Follow `data/horses.md` → "Placeholders (replaced…)": a horse without a public photo shows the **illustration of its coat** (`img/horses/illustrations/<coat>.webp`, `generic` as the fallback, then the pictogram tile), and on hover cross-fades to its pair `<coat>-2.webp` (the same two-photo hover; with no `-2` file it only zooms). One real photo → that photo alone.
- Migration: set `horses.coat` for the horses described in `data/horses.md` (alazán, castaño, tordo, negro, pinto, bayo) where empty.
- Illustration cards look intentional: same card, the illustration on a parchment background, a small "Foto pronto" label in the corner (bark, 11 px caps).

## 4. Picker and horse sheet text
- In the website's `HorsePicker` options: the horse's name, then under it **coat and tags** (e.g. "Alazán · Escuela"), never the caballerango's name (it means nothing to a visitor).
- The horse's sheet (opened from a card or the picker): both photos (or the illustration), name, coat, tags, the description / character line when written, then **"Lo cuida {nombre}"** with the caballerango's round photo when he has one, then the actions (Me interesa, Quiero rentarlo, Agenda una clase, by tag as in STEP-83B).

## 5. Ro
- Migration: Ro's title "Instructor de salto" / "Show jumping instructor" and his line "Si quieres saltar más alto, es con él." / "If you want to jump higher, he's your coach." (`data/team.md`). Ro and Mara are shown as equals: no "principal" anywhere. Remove the special case for Ro in `ClubProfiles.jsx` (`item.name !== 'Ro'`): his card says "Conócelo →" like any instructor.

## Check
- Nav shows EQUIPO and CABALLOS and scrolls to each section (ES and EN).
- Caballos: grid, picker, letters; "T" shows Tucán; no horse shows another horse's photo; horses without photos show the coat illustration (or the pictogram until the files exist).
- Picker options read "Alazán · Escuela", not a caballerango.
- Ro reads "Instructor de salto".
- `npm run build`, `npm run check:hover` pass.
