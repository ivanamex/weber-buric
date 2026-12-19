# STEP-102: demo horses are the real ones; "General" renamed

Ivana (18 Dec): "What's the difference between General and Todos?" and the demo still shows invented horse data (Cacao for sale at $165,000, 9 years, Cuarto de milla…).

1. Caballos filter: **Todos** = every horse. **General** was the status "school" (not in pensión, not for sale, not retired, not sold). Renamed **Del club** (ES) / **Club's** (EN), so the row reads Todos · Del club · En pensión · En venta · Retirados · Vendidos · Pendientes de salud.
2. Demo = real horses: the 64 horses of the stables with their real caballerango, tags (Escuela for the club's 14, Privado for Ginto, Fabian, Ibalak, Rio), photos and coats (`src/data/realHorses.js`, same list as the live database). Nothing invented: no breed, age, height, level or sale price until Mara gives them (fields simply empty).
3. The demo's sample families still need a boarded horse each to show "Mi caballo" and pensión charges: they use the real private horses Rio, Ibalak and Fabian, marked as demo owners only in the demo. Ration and health samples stay only on those three; no invented health history on the club's horses.
4. Old demo data saved in a browser is replaced on next open (data version bump).
