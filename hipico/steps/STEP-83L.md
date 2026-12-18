# STEP-83L: Bottom of the inner pages + Síguenos, designed properly

Ivana, 18 Dec (screenshots of /tienda): "this is very bad". What's wrong:
- **Next-step band:** "Agenda tu clase muestra · WhatsApp" is two bare buttons on a grey stripe, and it shows on the shop too, where it doesn't fit.
- **"También te puede interesar":** a huge centered title over three plain text links.
- **Síguenos card:**
  - it touches the screen's left edge, because `.sfollow`'s padding overrides `.scontainer`'s side padding (Claude's bug);
  - it repeats the footer's icons.

## 1. Related pages = photo cards
- Heading "También te puede interesar", 32 px, left-aligned in the container (like the section titles), 24 px above the cards.
- Three cards in a row (stacked on phones). Each card has:
  - the page's photo, 16:10 (from `SERVICE_PHOTOS` / the page's image);
  - the page name;
  - one line about it (`site.pages.relatedLine.<key>`);
  - "Ver →".
  - The level 2 hover: lift, shadow, photo zoom 1.04, mustard underline on the name.
- The shop links Clases · Caballos · Visítanos. The other pages keep today's choice, never the page itself.

## 2. Next step = one card, only where it fits
- Not on `/tienda`. The shop keeps its own quiet line, "¿No encuentras algo? …".
- On the other inner pages: one warm-white card with a photo on the left (`SERVICE_PHOTOS.classes`, 2:3 on a computer, top strip on phones).
  - Title: "¿Te esperamos en la pista?".
  - One line: "Tu primera clase dura de 15 a 20 minutos y cuesta $250." (from the `class_trial` price; hide the price part if it's missing).
  - Buttons: **Agenda tu clase muestra** (mustard) + **WhatsApp** (outline).

## 3. Síguenos = the club's photos, linked to Instagram
- Replace the card with a strip:
  - heading "Síguenos en Instagram", with the handle as a link beside it;
  - 6 square tiles (3 on phones, scrolling sideways) taken from the club's public photos (film-strip set, never app-only ones);
  - each tile opens the Instagram profile in a new tab;
  - the Instagram glyph shows on hover over a light olive veil.
- One "Ver en Instagram" outline button at the end of the row on a computer, under it on phones.
- Facebook stays in the footer icons only (no duplicate button).
- Inside the container with the normal side padding. Nothing touches the screen edge.
- When STEP-83I's feed source is chosen, the tiles switch to the real latest posts. Same markup.

## Check
- `/`, `/tienda`, `/visitanos` at 1920, 1440 and 390: nothing touches an edge; the shop has no trial band.
- Build, `check:seo`, `check:hover`.
