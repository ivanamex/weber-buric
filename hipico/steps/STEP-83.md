# STEP-83: Equipo y caballos (staff and horse profiles)

Ivana (17 Dec): Mara said yes, the project goes forward. First: profiles for the club's staff and its horses. Each person has **two photos: a portrait and one on a horse**. Mara first (Ivana sends her photos), 5 instructors in the demo, and the club's real horse names. Ivana (17 Dec, evening): the stables' whiteboard lists all 64 horses and the **caballerango** who looks after each one; the caballerangos are part of the team ("conoce a nuestros caballerangos"), and Dirección must be able to assign a horse to a caballerango.

## Data (`supabase/migrations/20261217_team_horses.sql`, safe to run twice)
- `instructors` becomes the staff table: add `role` (`owner|instructor|groom|staff`, default `instructor`), `title_es/en` ("Fundadora y entrenadora", "Instructor principal"), `tagline_es/en` (one short, fun line about their character or how they teach, from `data/team.md`; shown on the card under the name, in italics), `bio_es/en` (2–3 sentences), `disciplines text[]` (Salto, Doma, Iniciación, Equinoterapia…), `years` (riding/teaching), `photo` (portrait) and `photo_riding` (on a horse) as paths in the public `team-photos` bucket, `photos_bg` like the shop, `public bool` (shown on the website), `sort int`. Keep `name`, `specialty`, `active`.
- `horses`: add `public bool` (on the website, default true for confirmed `school` horses), `bio_es/en` (one or two lines: character, who it suits), `favorite_instructor` (optional, uuid), **`groom_id`** (uuid → `instructors` with `role = 'groom'`: the caballerango who looks after it), `groom_note` (free text, e.g. "Lo cubre: Carlos"), **`confirmed bool default true`** (false = "Por confirmar": Mara hasn't said yet whether it's a club or a pensión horse; such a horse is never picked for a class (`pick_horse` / `pickHorse` skip it), never in `public_site()`, and shows with a "Por confirmar" pill in the panel).
- **Live data** (all from `data/horses.md` and `data/team.md`, only where a row with that name doesn't exist yet):
  - the 8 **caballerangos** (Carlos, Pepe, David, Mario, Fran, Jorgito, Hector, Trino) as `role = 'groom'`, title "Caballerango", and **Oscar** as `role = 'staff'` ("Mantenimiento"); no photos yet, `public` false until a photo arrives;
  - all **64 horses** from the whiteboard table, each with its `groom_id` (Mario's eight stay with Mario; their cover goes in `groom_note`); the **16 confirmed club horses** as `status = 'school'`, `confirmed` true; the other 48 `confirmed` false;
  - the photos listed in `data/horses.md` (first = main; `sin-nombre/` files are not used);
  - the three people in `data/team.md` (Mara Wills `owner` "Fundadora · Hípico Riviera Maya"; Ro "Instructor principal"; Emi "Instructora") with their lines and photos as listed there. Nothing invented in live: every other field stays empty until Mara fills it in the panel, and an empty field is simply not shown anywhere.
- `public_site()` returns the public staff (name, title, disciplines, years, both photos) and the public horses (name, main photo, level, coat, age, bio) so the website reads them without signing in. Add it to the usual re-grant list.

## Photos and details from Ivana
- `data/horses.md` and `data/team.md` list what Ivana has sent, with the files in `public/img/horses/club/` and `public/img/team/club/`. The migration sets each listed photo on its horse / person (only where they have no photo yet), and new files added later go in with a follow-up migration the same way.
- **App only:** a photo marked "app only" in those files (a child in it) is stored with `photos_public` false for that photo (`horses.photos_public boolean[]`, same order as `photos`): families and management see it, `public_site()` never returns it, and a horse whose only photos are app-only is not on the website.

## Demo (seed `version: 9`)
- 5 people: Mara Wills (owner) + 4 example instructors with Mexican names, each with title, disciplines, years and a short bio, and both photos from `public/img/team/demo/` (`<slug>.webp` portrait, `<slug>-riding.webp` on a horse). **Chat Claude provides these files**; until they're in the repo use the pictogram placeholder (round sand tile with the helmet icon).
- The demo's horses get the 16 real names (replacing the made-up ones), keeping the demo's photos, levels and health records where a horse had them; the rest get the horse pictogram.

## Website
Not in this step: the public pages come in STEP-86 (Nosotros, with the team) and STEP-87 (Caballos). This step only makes `public_site()` return the data they need.

## App
- **Families:** the same profiles as the public website (STEP-86/87), inside the app. In the class card, the booking card and Hoy, the instructor's round portrait next to the name and the horse's round photo; a tap opens a **profile sheet**: both photos (the second one beside the first on a computer, swipe on a phone), name, title or coat · age · level, the line, disciplines, years, bio, "Le encanta…". Empty fields are not shown. Families also get **Equipo y caballos** in Más (instructors first, then the caballerangos, then the confirmed horses; a horse's sheet says who looks after it, "Lo cuida Pepe") (and the computer sidebar): the team and the school horses as cards, each opening the same sheet. App-only photos (a child in them) show here, never on the website.
- **Panel → Caballos:** a **Caballerango** column and filter (`?caballerango=<id>`), a "Por confirmar (48)" filter pill; the horse profile's Datos get **Caballerango** (select of the grooms) + note, and "Confirmar" (Escuela · Pensión, with the owner family for pensión). Bulk: select several horses in the table → "Asignar caballerango". **Equipo → a caballerango's sheet** lists their horses (round photos) with "Agregar caballo" / remove, so Mara can reassign either way. Hoy shows each class horse's caballerango in small text (who saddles it).
- **Panel:** Horario → Instructores becomes **Equipo** (`direccion/equipo`, in the sidebar after Caballos): a table (portrait, name, role, disciplines, active, en la página) and an editor (`EditKit`): Datos (name, role, title ES/EN, disciplines chips, years, bio ES/EN), **Fotos** (two drop zones side by side: "Retrato" and "Montando", resized in the browser like the shop's photos), "Mostrar en la página" switch. Caballos gets "Mostrar en la página" and the bio ES/EN fields.

## Check
- Demo: the 5 people and the 16 horses appear in the demo's panel and in the families' class cards.
- Live: 64 horses (16 confirmed, 48 "Por confirmar"), each with its caballerango; Mara, Ro, Emi and the 9 grooms/staff in Equipo; photos from `data/`. Reassign a horse from both sides (horse profile, caballerango's sheet) and in bulk. A "Por confirmar" horse is never assigned to a class.
- Panel: upload a portrait and a riding photo for a person and switch "Mostrar en la página"; `public_site()` returns them.
- `npm run build` and `npm run check:hover` pass.
