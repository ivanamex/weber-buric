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
