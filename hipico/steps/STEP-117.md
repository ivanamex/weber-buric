# STEP-117 · Certificates for the Escuela Hípico

Asked by Ivana (31 Dec). One printable certificate per level: Potrillos, Herradura 1–4 (program in the Claude Doc "Escuela Hípico · Programa de Herraduras").

## What
- `public/certificado/index.html` (static, noindex, like /plataforma): a form (idioma ES/EN, nivel, nombre, fecha, instructora) beside a live preview; **Imprimir o guardar PDF** prints one A4 landscape page with no margins.
- The artwork is generated (frame, foliage, the level's illustration, no text); everything exact is code: the club logo in the medallion, "Certificado", the level, the name, the line, place and date, the two signature lines (Mara · Fundadora, the instructor).
- Art per level in `public/certificado/art/<key>.jpg` (`potrillos`, `herradura-1` … `herradura-4`). A level appears in the list only once its art file exists. Today: Potrillos.
- `?nivel=herradura-2` preselects a level.
- Fonts self-hosted (Archivo, Hanken Grotesk); the logo is `logo-green.png` (171×226: sharp enough at the medallion's ~3 cm; a vector logo would be better).

## Not in this step
- A link from the panel (Dirección) and saving who got which Herradura: later, with the app's progress tracking.

## Round 2 (31 Dec): one background, the level mark in code
- Ivana chose the formal guilloche frame with one rider jumping in the lower-left corner. Two candidates are on the page as **Diseño**: Escudo A (`art/escudo-a.jpg`, Gemini, 2346 px) and Escudo B (`art/escudo-b.jpg`, ChatGPT, 1491 px); `?diseno=` preselects one. The flowered Potrillos art is gone.
- Every level uses the same background; the level mark is drawn in code under the date: 1–4 horseshoes (the club's `HORSESHOE_D`), six stars for Potrillos ("las seis estrellas"). All five levels are available.
- Each design carries its own positions (logo inside the ring, text block, signatures at the bottom right) in `DESIGNS`.
