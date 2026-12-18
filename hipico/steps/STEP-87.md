# STEP-87: Caballos (the herd and one page per horse)

Ivana (17 Dec): a page of its own for the horses, each horse with two photos and the same hover as the team (STEP-86's card). Full for the demo: placeholder photos where Mara hasn't sent them yet (rules in `data/horses.md`).

## Page `/caballos` · `/en/horses`
1. **Header:** eyebrow "Caballos", `h1` "Los caballos del club", one line ("Cada jinete encuentra su caballo: ponis para los más chicos, caballos tranquilos para empezar y saltadores para competir."), the horse-face clip.
2. **Filters** as pills (STEP-76 style, in the address so a filtered view can be shared): Todos · Escuela · Privados · En renta · En venta, then Ponis · Para empezar · Intermedios · Avanzados. A filter with no horse is hidden. Count "16 caballos".
3. **Grid of horse cards** (STEP-86's card, 4 across on a computer, 2 on a phone): two photos with the hover cross-fade; on the photo: name, then coat · age · level when known; corner pill "Conócelo →". Every card shows its tags as colored pills on the photo (Escuela sage, Privado slate, En renta mustard, En venta terracotta; rules in `data/horses.md`).
4. **"¿Con qué caballo vas a montar?"** band: the club assigns each class's horse by the rider's level (as the app does) + Agenda tu clase muestra.
5. Shared bottom of inner pages.

## Page `/caballos/<slug>` · `/en/horses/<slug>`
- Breadcrumbs, `h1` the horse's name, the two photos big (main left, second right; one under the other on a phone; a third and more in a small strip), a fact card (raza, pelaje, edad, alzada in cm, nivel, disciplina: only the fields Mara filled), the bio, "Le encanta…" line, the instructor who rides it most, and "Monta con <nombre>" → the class booking.
- En renta: "Disponible para renta" + the terms Mara wrote + WhatsApp. Horses for sale: the price (or "Precio a consultar"), the sale's WhatsApp button and the details already in the app.
- Prev / next horse arrows. 4 other horses at the bottom.

## Data
- Reads `public_site()` (STEP-83). **All 64 horses** with `public` on (not only school horses). Placeholder photos come from the club's own set in code (`data/horses.md` → Placeholders), only on the website, and disappear as Mara uploads real ones. App-only photos (a child in them) never appear here.
- Demo: the same page with the demo's horses.

## SEO
- `/caballos`: title "Caballos para clases de equitación en Playa del Carmen · Hípico Riviera Maya"; each horse page: "<Nombre>, <pelaje> · Caballos del Hípico Riviera Maya"; description from the bio, or a sentence built from the filled facts.
- Every horse page in the sitemap; `BreadcrumbList`; for-sale horses `Product` + `Offer` (only with a price).
- Alt text: "<Nombre>, <pelaje> con lucero, en el potrero del club" from the real facts; a placeholder photo's alt describes the photo, not the named horse.

## Check
- `/caballos` shows every public horse (64 in live), every one with two photos (real or placeholder), no two neighbours sharing a photo; hover cross-fades; filters work and change the address.
- `/caballos/ziva` opens directly, shows Ziva's real photo + a placeholder second; `/en/horses/ziva` the same in English.
- Vainilla's photo with the child is not on any public page.
- `npm run check:seo` and `npm run check:hover` pass.
