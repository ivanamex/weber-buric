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
