# STEP-83B: Equipo y caballos, easy to use

Ivana (17 Dec, after STEP-83): the data is in, but using it is confusing. Nobody should scroll a list of 64 horses. One rule for the whole step: **wherever you pick a horse or a person, you type a few letters and pick it; picking it opens its profile.**

## 1. One picker for horses and people (`components/Picker.jsx`)
- A search field with a dropdown (combobox): "Buscar caballo…" / "Buscar persona…". Typing filters as you type, ignoring accents and case ("tuc" → Tucán, "h" → H first). Each option: round photo, name, then small grey text (horse: caballerango · tags as colored pills; person: role). Up to 8 options visible, scrolls inside after that.
- Keyboard: arrows, Enter, Esc. Phones: opens as a bottom sheet with the field on top and the keyboard up.
- Empty field + click: the most used first (horses: Escuela; people: instructors), then A–Z.
- `HorsePicker` and `PersonPicker` wrap it, with an optional filter (only `renta`, only `escuela`, only grooms…).
- Replace every long `<select>` of horses or people with it: the caballerango's "Agregar caballo", the horse's caballerango field, bulk assign, the class's horse, rentals.

## 2. Dirección (management)
**Caballos** (`direccion/caballos`):
- Top of the page: the big `HorsePicker` ("Buscar entre 64 caballos…"). Picking a horse opens its profile. The table stays below it for whoever wants to browse, with the tag and caballerango filters.
- **Horse profile** reads top to bottom as one page: photos (main + second side by side, the rest in a strip) · name, coat, age, tags · **Caballerango** (round photo + name, tap → the person) with "Cambiar" (`PersonPicker`, grooms only) and the note · **Ración diaria** (the feed, as on the door labels: "2 Grano · 1 Avena · 1 Alfalfa", with times when given) · Salud · Dueño (Privado) · Renta (terms) · Bio / "Le encanta". Each block with its own Editar, as today.

**Equipo** (`direccion/equipo`):
- Top: `PersonPicker` ("Buscar en el equipo…") and filter chips Todos · Instructores · Caballerangos · Staff.
- **Person profile** as one page: the two photos · name, role, title · contact (phone with WhatsApp and call buttons, email) · **Sus caballos** (grooms: round photos in a grid, each tap → the horse; "Agregar caballo" with `HorsePicker`; remove with an ×) · **Clases** (instructors: this week's classes) · **Pago** (from Nómina: salary, frequency, next payment and the last 3 payments, "Ver en Nómina →"; link the person to the employee with `instructors.employee_id`, chosen once, created from here if missing) · notes. Each block with its own Editar.

## 3. Families (the app)
**Rentar un caballo** (Eventos → Renta, and "Rentar este caballo" on a horse's sheet):
- **Which horses (Ivana, 17 Dec):** for now every horse can be rented; Mara confirms later. One setting in Ajustes, **"Todos los caballos se pueden rentar"** (on by default), plus a per-horse "No se renta" switch in the horse profile. **Horses tagged `privado` are never offered for rent** (unless Mara also tags them `renta` herself). Live data: switch "No se renta" on for **H, Rosa Negra and Nylah** (`data/horses.md`). With the setting off, only horses tagged `renta` are offered. Escuela horses busy in a class at that time are not offered for that time.
- One screen: `HorsePicker` with the rentable horses → the chosen horse's card right under it (photo, name, coat, character line, rent terms, caballerango) → date, start time, hours → price → **Reservar**. Changing the horse in the picker swaps the card in place. No list of horses to scroll.
- If no horse is rentable: "Por ahora no hay caballos en renta. Escríbele a Mara" + WhatsApp.

**Equipo y caballos** (Más / sidebar): `HorsePicker` and `PersonPicker` at the top, then the cards. A horse's sheet shows its tags, the caballerango ("Lo cuida Pepe") and, when it can be rented, **Rentar este caballo**.

## 4. Website: "Conoce al equipo" and "Conoce a los caballos" on the home page
These go on the home page now (the separate pages, SEO and filters still come in STEP-84 to STEP-87):
- After Competencias: **Conoce al equipo**: the team cards with the Eco Tours hover (second photo cross-fades in 400 ms, lift 4 px, "Conócela →"; STEP-86 has the card's details). Owner and instructors first, then the caballerangos who have a photo.
- Right after: **Conoce a los caballos**: a horizontal strip of horse cards (two photos each, same hover, tags as colored pills), drag/swipe like the film strip, plus a `HorsePicker` "Busca un caballo" above it. Only `public` horses; app-only photos never appear; placeholders as in `data/horses.md`.
- A card opens the horse's sheet: both photos big, name, coat, tags, character line, caballerango, and one action by tag: **Me interesa** (any horse) → the contact form prefilled "Me interesa {caballo}" with "Escríbele a Mara" + WhatsApp; rentable → "Quiero rentarlo" (next to Me interesa); En venta → price + "Me interesa comprarlo"; Escuela → "Agenda una clase con {caballo}" (opens the Clases lightbox). The message names the horse so Mara sees it in Mensajes.
- The person's sheet: both photos, name, title, line, disciplines; instructors get "Agenda una clase".

## Demo
Same in `/demo` with the demo's horses and people.

## Check
- Dirección → Caballos: type "cap" → Capish → its profile with ración, caballerango, tags. Change the caballerango from the profile and from Equipo → Pepe → "Agregar caballo".
- Dirección → Equipo → Pepe: his horses, contact, pay.
- Family → Rentar: pick a horse in two taps, see its card, reserve.
- `/`: Conoce al equipo (hover swaps the photo) and Conoce a los caballos; a horse's "Me interesa" opens the form with the horse named.
- Phones (390×844): every picker opens as a sheet with the keyboard; nothing needs a long scroll.
- `npm run build`, `npm run check:hover` pass.
