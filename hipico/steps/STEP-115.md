# STEP-115 · Answers first: trial button in the hero, "¿Primera vez?", kids' activities grouped

From Ivana's review of ChatGPT's concept site (20 Dec). We take its hero button and its first-visit block; prices stay visible (no tabs), nothing hidden behind accordions.

## 1. Hero buttons
- Main (mustard): **Clase muestra · $250** (price live from `public_site()`, `class_trial`; without a price: "Agenda una clase muestra"). Opens the Clases lightbox on Clases individuales with Clase muestra selected.
- Second (outline on the video): **Clases y precios** → #clases (replaces "Ver clases y precios").
- Four languages.

## 2. "¿Primera vez en la pista?" (new block right under the hero, before 01 Clases y precios)
- Text left, club photo right (a real club photo, no children unless approved).
- "Prueba una clase antes de elegir un plan. Dinos quién va a montar y qué día les gustaría venir; el club te confirma la hora por WhatsApp."
- Facts in one row: **$250 MXN · 15 a 20 min · Desde los 2 años** (all from Mara's 2027 list).
- One button: **Agendar clase muestra** (same action as the hero button).

## 3. Kids' activities in one visible group
- Campamentos, Pony Friday and Fiestas infantiles sit under one heading **Actividades infantiles**, each with its line and button always visible (no accordion, no click to read).
- Desarrollo personal con caballos stays beside them as its own box (it is not only for children).

## 4. Horses section line
- Title **"{n} caballos. {n} historias."** with the live count of horses shown on the site (not a fixed 64).
- Lead: "De Alaska a Churrito, cada caballo tiene su carácter y su caballerango." (both real horses in `data/horses.md`). The second sentence is open: it must work for visitors who don't know the horses yet (no "busca a tu favorito"). To discuss 21 Dec.
- Our grid, search and A–Z stay as they are. Four languages.

## Open (decide before building)
- Trial booking: keep today's flow (details + pay online) or put **Continuar en WhatsApp** first and paying online second, for the trial class only.

## Check
`npm run build`, `check:seo`, `check:hover`, 390 / 1280 / 1440 in ES and EN.
