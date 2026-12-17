# STEP-83: Equipo y caballos (staff and horse profiles)

Ivana (17 Dec): Mara said yes, the project goes forward. First: profiles for the club's staff and its horses. Each person has **two photos: a portrait and one on a horse**. Mara first (Ivana sends her photos), 5 instructors in the demo, and the club's real horse names.

## Data (`supabase/migrations/20261217_team_horses.sql`, safe to run twice)
- `instructors` becomes the staff table: add `role` (`owner|instructor|groom|staff`, default `instructor`), `title_es/en` ("Fundadora y entrenadora", "Instructor principal"), `tagline_es/en` (one short, fun line about their character or how they teach, from `data/team.md`; shown on the card under the name, in italics), `bio_es/en` (2–3 sentences), `disciplines text[]` (Salto, Doma, Iniciación, Equinoterapia…), `years` (riding/teaching), `photo` (portrait) and `photo_riding` (on a horse) as paths in the public `team-photos` bucket, `photos_bg` like the shop, `public bool` (shown on the website), `sort int`. Keep `name`, `specialty`, `active`.
- `horses`: add `photo_riding` is not needed (horses already have `photos`, first = main); add `public bool` (on the website, default true for `school` horses), `bio_es/en` (one or two lines: character, who it suits), `favorite_instructor` (optional, uuid).
- **Live data:** insert the club's horses by name only, `status = 'school'`, level unset, no photos, where a horse with that name doesn't exist yet: Mad Hatter, Vainilla, Chocolate, Cacao, Lucy, Suri, Rosa Negra, Ziva, Holy Moly, Fabian, Ginto, Mani, Luminous, Raitos, Chula, Elias. Insert **Mara Wills** as `role = owner`, title "Fundadora · Hípico Riviera Maya", no bio and no photos until Ivana sends them. Nothing invented in live: every other field stays empty until Mara fills it in the panel, and an empty field is simply not shown anywhere.
- `public_site()` returns the public staff (name, title, disciplines, years, both photos) and the public horses (name, main photo, level, coat, age, bio) so the website reads them without signing in. Add it to the usual re-grant list.

## Photos and details from Ivana
- `data/horses.md` and `data/team.md` list what Ivana has sent, with the files in `public/img/horses/club/` and `public/img/team/club/`. The migration sets each listed photo on its horse / person (only where they have no photo yet), and new files added later go in with a follow-up migration the same way.
- **App only:** a photo marked "app only" in those files (a child in it) is stored with `photos_public` false for that photo (`horses.photos_public boolean[]`, same order as `photos`): families and management see it, `public_site()` never returns it, and a horse whose only photos are app-only is not on the website.

## Demo (seed `version: 9`)
- 5 people: Mara Wills (owner) + 4 example instructors with Mexican names, each with title, disciplines, years and a short bio, and both photos from `public/img/team/demo/` (`<slug>.webp` portrait, `<slug>-riding.webp` on a horse). **Chat Claude provides these files**; until they're in the repo use the pictogram placeholder (round sand tile with the helmet icon).
- The demo's horses get the 16 real names (replacing the made-up ones), keeping the demo's photos, levels and health records where a horse had them; the rest get the horse pictogram.

## Website: "Nuestro equipo" and "Nuestros caballos"
- A new section **Equipo** after Competencias (nav item "EQUIPO", rail "05 Equipo", the later numbers move up one), only when at least one public person has a portrait.
- **Staff cards** in a row (4 on a computer, swipe on phones): the portrait 3:4; on hover (computer) or tap (phone) it cross-fades to the riding photo (400 ms); a person with only one photo just shows it. Under it: name, title, the tagline (one line, italic, bark), disciplines as small sage pills, "12 años enseñando". Click → a lightbox with both photos side by side and the bio.
- **Caballos** right under it: a horizontal strip of round-cornered horse cards (main photo, name, level pill, "Ideal para principiantes"-type line from the bio), only horses with `public` and at least one photo. A horse with no photo is not shown on the website (it still exists in the app). "Ver todos" opens a grid lightbox.
- Section title "Quién te enseña" / "Who teaches you", one short line under it.

## App
- **Families:** in the class card and the booking card, the instructor's round portrait next to the name (tap → a small sheet with both photos, title, disciplines); the horse already shows its photo.
- **Panel:** Horario → Instructores becomes **Equipo** (`direccion/equipo`, in the sidebar after Caballos): a table (portrait, name, role, disciplines, active, en la página) and an editor (`EditKit`): Datos (name, role, title ES/EN, disciplines chips, years, bio ES/EN), **Fotos** (two drop zones side by side: "Retrato" and "Montando", resized in the browser like the shop's photos), "Mostrar en la página" switch. Caballos gets "Mostrar en la página" and the bio ES/EN fields.

## Check
- Demo: `/` shows Equipo with 5 cards (hover swaps to the riding photo) and the horse strip; the lightboxes open; ES and EN.
- Live: the 16 horses and Mara appear in the panel; the website shows nothing for them until photos are added (no empty cards).
- Panel: upload a portrait and a riding photo for a person, switch "Mostrar en la página", see it on `/`.
- `npm run build` and `npm run check:hover` pass.
