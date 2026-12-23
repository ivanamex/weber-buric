# STEP-116 · Emi's profile photo

Asked by Ivana (23 Dec): Emi's profile photo becomes the new one (smiling, in her helmet, on a pinto pony), replacing the face-paint portrait the audit flagged.

## What
- `public/img/team/club/emi-2.webp` (1200×1600, 3:4). New name so no browser keeps the old one cached.
- Live: `20270104_emi_photo.sql` sets `instructors.photo` for Emi, only while the old `emi.webp` is still set (a photo changed in the panel is never overwritten). The riding photo (`emi-candid.webp`) stays.
- Demo: `seed.js` uses the new photo (seed 17); saved demo states get it once.
- `emi.webp` stays in the repo (not shown anywhere).

## Check
`npm run build`, the team card and Emi's profile on the website and in the app.
