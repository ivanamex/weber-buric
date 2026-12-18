# STEP-83N: No invented prices left in the app

The live `prices` table matches Mara's 2027 list (classes, plans, packages, enrollment, monthly rentals). These four are still invented:
- `from_birthday` 8,500
- `from_coaching` 1,200
- `from_earlyStim` 450
- `rental_per_hour` 850

## Do
- Family app (`More.jsx`): a quote service with no price shows its text and "Pregúntanos" only, never "desde $…".
- Remove the hourly horse rental from the app. Mara's rental is monthly with an exclusive horse (renta parcial / media renta), shown on the website.
- Migration: delete the four keys from `prices` (safe to run twice). Remove the defaults from `prices.js` and the demo seed, so demo mode shows the same as live.
- Pensión stays with no price ("Pregúntanos por disponibilidad y precio") until Mara gives it.

## Check
- Demo and live family app: no price that isn't on Mara's list.
- Build, `check:hover`.
