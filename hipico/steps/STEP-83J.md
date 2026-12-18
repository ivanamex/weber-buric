# STEP-83J: Ivana's feedback round (18 Dec, afternoon)

Items are added as Ivana sends them; build them all in one go when she says "do STEP-83J".

## 1. Clases y precios: the "¿Dudas?" row
Today it's a line of text plus two dark sage pills (WhatsApp · Llamar). It looks odd, and "Llamar" doesn't show which number gets called.

Replace it with one warm-white contact card under the three price cards: full width, the site's card radius and shadow, `--pad-l`.
- **Left:** "¿Dudas? Te contestamos hoy." (Archivo, 22 px), and under it in body size: "Escríbenos, mándanos un WhatsApp o llámanos."
- **Right:** three equal options in a row (they stack on phones), each with an icon tile, a label and the actual contact:
  1. **WhatsApp** · "+52 984 143 6457" → `wa.me` with the classes message.
  2. **Llamar** · "984 143 6457" → `tel:` (on a computer the number shows so it can be dialled by hand).
  3. **Escríbenos** · "Te respondemos por correo" → the contact form (`ContactSheet`, service `classes`).
- Option style: the level 2 hover (mustard tint + edge, lift 2 px). No dark pills.
- Data comes from `CONTACT` only; leave out anything empty.

## 2. Hovers that always show (Ivana, 18 Dec: still nothing on her laptop, e.g. "Inscribirme", "Lo quiero", "Agenda tu clase muestra")
**Cause:** every website hover sits inside `@media (any-hover: hover)`. Some Windows laptops with a touch screen (like Ivana's) report no hover device to Chrome even with a touchpad, so those rules never apply. The switch from `hover` to `any-hover` didn't help her. Also, the outline buttons' hover (a 14 % tint) is too faint to notice.
- **Fix the gating:**
  - Remove `@media (any-hover: hover)` / `(any-pointer: fine)` around hover rules on the website and in the app: hovers apply everywhere.
  - On phones a tapped button can keep its hover look until the next tap. That's acceptable; `(any-hover: none)` rules for `:active` stay.
  - JS that checks `matchMedia('(hover…)')` uses a real mouse event instead: `pointermove` with `pointerType === 'mouse'` sets `html.has-mouse`. Example: the film strip arrows show on `.has-mouse`.
- **Make button hovers obvious** (site `.sbtn` family; the app's `.btn` keeps its levels but gets the same lift):
  - **Main (mustard `.sbtn--deep`):** lift 3 px, scale 1.03, a deeper mustard shadow, a slightly brighter fill, and the arrow (if any) slides 4 px.
  - **Outline (`.sbtn--line`):** fills with olivewood `#33352A`, text white, lift 3 px + shadow.
  - **Sage pills (`.sbtn--sage`):** brighter + lift 2 px + shadow.
  - 180 ms ease. With reduced motion: no lift or scale; the fill and shadow change stays.
- **Check:**
  - Playwright with `hasTouch: true` (which reports no hover, like her laptop) must still change these buttons' style on `page.hover()`.
  - Add that profile to `check:hover`, which must pass.

## 3. Pensión window (Ivana, 18 Dec, screenshot)
- **Price:** "$9,500" is the example price from the first build (`boarding_monthly` in `prices.js` and the `prices` table). Mara never gave it.
  - Until she does, show no price: the row reads "Pensión mensual · Pregúntanos por disponibilidad y precio", with WhatsApp.
  - Set `boarding_monthly` to null in the database (migration) and in `prices.js`. The demo keeps its example.
  - Every place that shows the pensión price (the Pensión section, this window, the app's Mi caballo for real data) hides the line when the price is empty. No "$0".
- **Separators:** the list rows end with a rule, and the price row adds two more rules at the bottom. Fix it so there's no rule after the last list item and one rule above the price block only.
- **New intro** (under the title, replacing "Tu caballo, cuidado todos los días en el club."):
  - ES: "Cuidamos a tu caballo como al nuestro, con atención especial a su alimentación: comen 7 veces al día. Requiere trabajo y dedicación, pero respeta su forma natural de comer, en porciones pequeñas a lo largo del día, y cuida su digestión y su salud."
  - EN: "We look after your horse like our own, with special attention to feeding: our horses eat 7 times a day. It takes work and dedication, but it respects how horses naturally eat, little and often through the day, and it looks after their digestion and health."
  - The first list item becomes "Alimentación 7 veces al día, a la medida de tu caballo". Drop the separate "Alimentación a la medida…" line.
  - No medical promises (no "evita cólicos"); Mara can add specifics later.
- The same intro goes on the website's Pensión section.

## 4. Suri and Lucy in the singular (Ivana, 18 Dec)
Each card is one horse, so the text is singular. Migration: update `bio_es` / `bio_en` where it is still the plural line.
- **Suri:**
  - ES: "Una de las mejores maestras del club: con ella aprendimos a montar. Paciente, noble y siempre tranquila; la quieren niños y adultos."
  - EN: "One of the club's best teachers: we learned to ride with her. Patient, noble and always calm; kids and adults love her."
- **Lucy:**
  - ES: "Maestra paciente y noble: con ella muchos niños y adultos dieron sus primeros pasos a caballo. Tranquila y cariñosa, la quieren todos."
  - EN: "A patient, noble teacher: many kids and adults took their first steps in the saddle with her. Calm and gentle, everyone loves her."
- **"Lo cuida" / "La cuida":** a mare's sheet reads "La cuida {nombre}".
  - Use `horses.sex` when it's set (mare → La).
  - For Suri and Lucy, set `sex = 'mare'` in the same migration.
  - Unknown sex keeps "Lo cuida".

## 5. Buy packages online (Ivana, 18 Dec)
Packages (5 · 10 · 15 · 20) are bought and paid on the website like plans. Then the app counts them, because money taken with nothing to count it against isn't acceptable.

**Website (`Enroll.jsx`):**
- Paquetes tab: the main button becomes **Comprar paquete →**, which opens the same details step as plans:
  - fields: rider, parent, phone, email (no start date);
  - payment: **Tarjeta · Transferencia · En el club**, exactly as today.
  - A text link "Prefiero escribir" → contact form prefilled.
- The Clases y precios card's button "Lo quiero" → **Comprar**, opening the lightbox on that package.

**Database (migration):**
- `web_enroll` accepts `option = 'pack_5|10|15|20'` → a `payments` row with `service = 'pack'`, the amount from `prices`, `meta.kind = 'pack'`, and `meta.classes = N`.
- New table `class_packs`: id, family_id, classes, used, starts_on, expires_on (= paid date + 6 months), payment_id. RLS: management all; a family reads its own.
- When a pack charge is paid (`apply_plan_payment()`, card result, approve receipt, cash): insert its `class_packs` row once.

**Booking:**
- A rider with no plan classes left, whose family has an active pack (not expired, used < classes), can **Confirmar clase (paquete)**.
- `book_pack_class()` takes one class from the family's pack that expires first. Cancelling ≥12 h before returns it; a no-show uses it.
- The demo mirrors this.

**App:**
- Family Mi plan / Inicio: a pack card, "Paquete · 7 de 10 clases · vence 18 jun", shared by the whole family.
- Dirección:
  - Familias shows the pack balance;
  - Cobros concept "Paquete";
  - "Agregar paquete" in a family, for packs sold at the club.

**Check:** buy a 5-class pack on the website (demo), book a class with it, cancel it, and confirm the balance at each step.
