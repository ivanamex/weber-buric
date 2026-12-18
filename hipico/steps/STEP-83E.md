# STEP-83E: Mara's 2027 prices on the website

Source: `data/prices-2027.md` (her two flyers + her rental text). Print her numbers as they are; the site calculates nothing (no "Ahorras N%", no per-class maths). No "Mejor precio por clase" anywhere. Keep our plan icons and accents. We still push the bigger plans.

## Prices (`prices` table via migration `20261221_prices_2027.sql` + `data/prices.js` defaults, demo too)
- `plan_4` 3200 · `plan_8` 5500 · `plan_12` 7900
- `class_trial` 250 · `class_single` 950 · `class_extra` 950 (app only; the website no longer offers "Clase adicional")
- new keys: `enrollment_yearly` 2500 · `class_intro` 1250 · `class_private` 1600 · `pack_5` 4500 · `pack_10` 8500 · `pack_15` 12000 · `pack_20` 15000 · `rent_partial` 10500 · `rent_half` 13500
- re-grant anon on the public functions (see CLAUDE.md)

## Clases lightbox (`site/Enroll.jsx`): three tabs
1. **Plan mensual** (default): 4 · 8 · 12 cards as now ("1 / 2 / 3 por semana", own icon and accent), 12 preselected with a **Más popular** tag (Mara's). Summary: the price "/mes", "+ Inscripción anual $2,500" under it, and Mara's 5 rules in a small "Cómo funciona" list (short, her wording). Online payment stays as today.
2. **Paquetes** (new): 5 · 10 · 15 · 20 cards with her lines ("$900 por clase · ahorras $50" … as printed), "Sin inscripción · sin compromiso de horario", her 3 rules. No online payment yet: the main button = **Lo quiero** → contact form + WhatsApp prefilled "Me interesa: Paquete de N clases".
3. **Clases individuales**: Clase muestra $250 (15 a 20 min, tag "Ideal para empezar"), Clase suelta $950, Experiencia de iniciación $1,250 (1 hora), Clase privada $1,600 (1 hora). Muestra and Suelta pay online as today; Iniciación and Privada → contact / WhatsApp prefilled.

## Renta de caballo (new lightbox, `ServiceSheet`)
Opened from the Pensión section ("Renta de caballo" button). A horse's sheet keeps "Quiero rentarlo" → the contact form with the horse's name (more useful than the general sheet). Content = Mara's text without emojis/asterisks: intro · Qué incluye · Qué no incluye · three type cards (Renta completa "Precio según el caballo", 6 meses mínimo · Media renta $13,500/mes, 6 meses · Renta parcial $10,500/mes, 4 clases por semana, 4 meses mínimo (her newest text; the flyer said 3, change if Mara says so)) · the closing note. Main button "Quiero rentar un caballo" → contact / WhatsApp.

## App
Mi plan / Cambiar plan: no "Mejor precio" fact; 12 preselected with "Más popular". Prices come from the table. Packages, the yearly fee and rentals as charges in the app = a later step (not this one).

## Check
Build, `check:hover`, Clases lightbox with no scroll at 1440×900 and 1280×720 (all 3 tabs), 390×844 stacked; ES and EN.
