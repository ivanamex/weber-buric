# STEP-115 · Answers first: one trial window, "¿Primera vez?", kids' activities, audit quick fixes

From Ivana's review of ChatGPT's concept site and its UI/UX audit (20 Dec). Built unattended overnight on 20 Dec with the decisions below (Ivana: "write a step", then asleep). Prices stay visible (no tabs); nothing hidden behind accordions.

## 1. One trial window everywhere (`site/TrialSheet.jsx`)
- Every "clase muestra" action opens the same window: the hero button, the new "¿Primera vez?" block, the Clase muestra row and button in Clases y precios, the sticky phone button, the trial card at the bottom of inner pages.
- Content: "Clase muestra", **$250 MXN** (live `class_trial`; hidden when 0), "15 a 20 min · Desde los 2 años · Sin inscripción ni compromiso mensual", optional **Quién va a montar** and **Día de preferencia**, "El club te confirma la hora por WhatsApp."
- Main button **Continuar en WhatsApp** (the club's number, prefilled with the name and day when given; counts as a lead). Second, a text link **Prefiero apartar y pagar en línea** → the Clases window on Clases individuales with Clase muestra selected (today's flow, unchanged).
- Esc, scrim and × close it; focus returns; one scroll lock; bottom sheet on phones.
- Decision taken: WhatsApp first for the trial only (audit P1 "two trial buttons do different things"); plans and packages keep online payment.

## 2. Hero buttons
- Main: **Clase muestra · $250** (without a price: "Agenda una clase muestra") → the trial window.
- Second: **Clases y precios** → #clases.

## 3. "¿Primera vez en la pista?" (new block right under the hero, before 01 Clases y precios)
- Text left, a club photo right (the grooming hands photo already on the site).
- "Prueba una clase antes de elegir un plan. Dinos quién va a montar y qué día les gustaría venir; el club te confirma la hora por WhatsApp."
- One row of facts: **$250 MXN · 15 a 20 min · Desde los 2 años** (Mara's 2027 list). One button: **Agendar clase muestra** → the trial window.

## 4. Kids' activities grouped, all visible
- Campamentos, Pony Friday and Fiestas infantiles under one heading **Actividades infantiles**; Desarrollo personal con caballos beside them on its own (not only for children). No accordion.

## 5. Horses
- Title **"{n} caballos. {n} historias."** with the live count of horses shown.
- Lead: "De Alaska a Churrito, cada uno tiene su nombre, su carácter y su caballerango." + the existing care sentences ("Los cuidamos todos los días… Conócelos antes de montarlos."), which work for visitors who don't know the horses. Ivana can still swap the ending.
- Horses with a real photo come first in the grid (drawings "Foto pronto" after them).

## 6. Audit quick fixes
- **Cookie card** never covers the hero buttons: on a computer it moves bottom-right, above the WhatsApp button; on phones it stays at the bottom and the hero keeps its buttons above it.
- **Section numbers**: Equipo and Caballos have no side number (they have no rail column), so the others are renumbered 01–07 without a jump (Equinoterapia 04, Pensión 05, Comunidad 06, La app 07).
- **Nav on a computer**: links 13 px (from 12), checked on one line at 1180/1280/1440 in ES and EN, readable over the brightest hero frame.

## Not in this step (waiting on Mara / Ivana)
- 12 classes and 20 classes preselected (audit P1): Mara's choice, to decide.
- Annual fee $2,500 shown when choosing a plan but not charged online (audit P1): Mara says how she collects it.
- 15 vs 20 min from Playa del Carmen: one figure for both pages.

## Check
`npm run build`, `check:seo`, `check:hover`, 390 / 1280 / 1440 in ES and EN, the trial window from every entry point.
