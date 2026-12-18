# STEP-83K: Styling fixes (Ivana, 18 Dec, afternoon)

Collected while Codex builds STEP-85. Build it after STEP-85 is pushed, so the two don't clash. Items are added as Ivana sends them.

## 1. "¿Dudas?" card: text spills out of the option
"Te respondemos por correo" runs past the Escríbenos option's edge (screenshot at ~1180–1440 px). The cause is `.pask__opt small { white-space: nowrap }` in three equal columns.
- Let the line wrap (`white-space: normal`), and keep the phone numbers on one line (`.pask__num { white-space: nowrap }` on the number only).
- Give the options a minimum width so the row goes to 1 + 2 or stacks before it squeezes: `grid-template-columns: repeat(auto-fit, minmax(220px, 1fr))`.
- Check at 1180, 1280, 1440 and 390 px: no text past an edge. `check:hover`'s 12 px edge rule must pass.

## 2. "Agenda tu clase muestra" button (Ivana, screenshot of the Clases individuales card)
She flagged the spacing around this button. Make the three price cards' bottoms match:
- the note line, 16 px, then the button;
- the button 44 px tall (same as "Inscribirme" and the packages button), never wider than its label + 28 px each side;
- the same bottom padding in all three cards, with the buttons on one line across the cards (`margin-top: auto` on the button).
- If Ivana meant something else here, she'll say.

## 3. No "Comprar" for packages
"Comprar" sounds hard. Use **"Apúntate"** / "Sign up":
- the Paquetes card's button on the home page (`site.prices.buy`);
- the footer button in the Clases window's Paquetes tab ("Comprar paquete" → "Apúntate");
- any toast or email text that says "compra" for a package → "inscripción al paquete".

## 4. Hoofprints don't follow the mouse on Ivana's laptop
`site/Hoofprints.jsx` decides "computer or phone" once, with `matchMedia('(any-hover: hover) and (any-pointer: fine)')` (lines ~253 and ~294). Her touch-screen laptop answers false, so she gets the phone version: a few still trails, no prints under the mouse. It's the same cause as the hovers in STEP-83J.
- Switch to the mouse mode on the first `pointermove` with `pointerType === 'mouse'` (or when `html.has-mouse` is already set).
- Keep the phone trails until then.
- Reduced motion stays off as today.
- Check: Playwright with `hasTouch: true`, move the mouse, and prints appear.

## 5. New photo for Renta de caballo (Ivana, from the club's old site)
Three photos cropped into `public/img/club/`: `horse-grazing.webp` (808×1080, bay grazing under a big sky), `mare-foal.webp` (824×1080, mare and foal at the hay) and `horse-kiss.webp` (450×603, a girl kissing a buckskin; kept in `data/app-only-photos/`, not public).
- **Renta de caballo window:** `SERVICE_PHOTOS.rent` = `horse-grazing.webp` instead of the jump photo; focal point ~`50% 55%` so the head stays in frame at every size.
- **`mare-foal.webp`:** add to the Familias film strip and keep it for the Pensión page (STEP-88).
- **`horse-kiss.webp`:** app only, like the other photos with a child (unless Ivana says the girl's family agreed). It's also low resolution.

## 6. Intro under "Conoce a los caballos" (Ivana)
One short lead next to or under the title, like the other sections' `slead`. The number comes from the live data (the horses shown), never hard-coded.
- ES: "Son {n} y cada uno tiene su nombre, su carácter y su caballerango. Los cuidamos todos los días con dedicación: comen 7 veces al día, los revisa el veterinario y trabajan a su ritmo. Conócelos antes de montarlos."
- EN: "There are {n} of them, each with a name, a character and a groom of their own. We care for them every day: they eat 7 times a day, the vet checks on them and they work at their own pace. Meet them before you ride."
- STEP-87's Caballos page uses the same lead.
