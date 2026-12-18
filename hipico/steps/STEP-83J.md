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
