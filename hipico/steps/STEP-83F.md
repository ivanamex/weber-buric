# STEP-83F: Back office in order (real data, way in, pickers)

Ivana, 18 Dec: no new back office. Tidy the existing Dirección panel, give it a door from the website, remove invented data, and never make anyone scroll through 64 horses.

## 1. Real data only (migration `20261224_real_data.sql`, live database)
Delete:
- invented instructors Mariana López, Diego Ramírez, Sofía Castillo;
- the 20 sample weekly classes (`slots`) that use them (and their cancellations);
- the 3 old test charges (plan, pending, Sep–Oct 2026, old prices);
- the sample camp (5–30 Jul 2027, $12,500): the website box then shows "Pedir informes".

Keep: Mara, Ro, Emi, Nico, the 8 caballerangos, Oscar, the 64 horses, families Weber and Familia Buric (Ivana's own, with Zara).
The demo (`/demo`) keeps its sample data: it is only the demo.

## 2. A door from the website
- `/admin` → the management sign-in (same email code as `/app`); signed in as management → Resumen.
- Website footer: small link "Acceso del club" → `/admin`.
- Management emails: weber.buric@gmail.com today; Mara's added when she gives it.

## 3. Organized sidebar (computer) and Más (phone)
Groups with a small label:
- **Hoy:** Resumen · Hoy · Horario
- **Club:** Caballos · Equipo · Familias
- **Dinero:** Cobros · Nómina · Rentabilidad
- **Web:** Mensajes · Tienda
- Ajustes, Volver al sitio and Salir at the bottom.

Resumen stays the dashboard (first screen).

## 4. Pick, don't scroll
Everywhere a horse or a person is chosen or browsed in Dirección (Caballos, Equipo, Horario's horse view, assigning a horse to a class or a caballerango, Nómina's employee):
- the shared `Picker` (type a letter, matches as you type) on top;
- an A–Z bar under it on phones;
- the list shows the first 12 only, then "Ver todos (N)".

Never a full list of 64 as the first thing on screen.

## 5. Gaps
- Equipo roles: add **Oficina** (`office`; "Oficina" / "Office"), after Staff.
- Horse profile: **Peso (kg)**: `horses.weight_kg`, optional, in Datos and on the profile.
- Horario → Nueva clase: time presets as chips: **Mañana 7 · 8 · 9** and **Tarde 16 · 17**, all toggled with one tap, still editable.

## 6. Look (Ivana, 18 Dec, screenshot of Nómina)
- Sidebar narrower (it takes ~340 px of a 1920 screen): 248 px wide, 44 px rows.
- Tables fit the page: compact header labels, names on one line, no sideways scroll at 1440 for Nómina, Caballos, Familias, Cobros.
- Photos in Dirección are thumbnails (Equipo cards and profiles: round 48–64 px in lists, max 160 px in a profile), never full size.

## 7. The demo uses the real team too
`/demo` shows Mara, Ro, Emi, Nico and the 8 caballerangos and real horses, never invented people. Nómina in the demo: no real person with a made-up salary; two sample rows named by role ("Instructor · ejemplo", "Caballerango · ejemplo"). Bump the seed version so saved demos refresh.

## Check
- Live: no invented names anywhere in Dirección.
- `/admin` signs in.
- Pickers on 390×844 and 1440×900.
- Build passes, and `check:hover` passes.
