# STEP-92: French and Russian, like Eco Tours (back office Spanish only)

Built by Codex while Claude does STEP-94, 90 and 91 (see the parallel-work rules at the end).

Languages on the public site: **Español** (default, `/`), **English** (`/en`), **Français** (`/fr`), **Русский** (`/ru`).

## Website
- Every site text gets FR and RU: `site.*`, `shop.*`, `learn.*`, `profiles.*` and the other public keys, about 900 strings, in `src/i18n/fr.json` and `ru.json`.
  - A key that's missing falls back to English, never to the key's name.
- Paths: `/fr`, `/fr/boutique`, `/fr/visitez-nous`, `/fr/blog/<slug>`, `/ru`, `/ru/magazin`, `/ru/kontakty`, `/ru/blog/<slug>`.
  - Each page gets its own title and description (check:seo rules).
- Language menu: ES · EN · FR · RU, showing the language names (Español, English, Français, Русский).
- Club data from the database (horse bios, team taglines, events):
  - add `_fr` / `_ru` columns;
  - fill them by translating the Spanish;
  - show English until a field is filled.
- Blog: each post gets `.fr.md` and `.ru.md`.
  - Health posts follow the same rule as in Spanish: nothing goes live before the vet review.
- Prerender all four languages; hreflang for es-MX, en, fr, ru, plus x-default.

## No gate
Ivana reads Russian and French. All four languages go live at once: in the sitemap, with hreflang and indexing (when indexing is switched on). A native speaker can re-check later.

## The app
- **Back office (`/app/direccion`): Spanish only.** No language toggle; it always renders in Spanish.
- The family app keeps Español/English, unchanged.

## Check
- Every page in all four languages at 1440 and 390: no English leaking into FR/RU, no overflow from longer words (French and Russian run longer).
- `check:seo` covers the new routes; `check:hover`.

## Parallel work (Codex builds this step)
Claude is building STEP-94, 90 and 91 at the same time. Those steps touch `SiteLayout.jsx` (footer, anchor scroll), `OnePage.jsx`, `learn/Learn.jsx` and `site.css`.
- In those files, touch only what languages need (the language menu, paths), in small hunks.
- Pull with `git pull --rebase` before every push. On a conflict, keep both sides.
- Last thing before your final push: pull, then translate any new `es`/`en` keys Claude added (footer, `learn.*`) into `fr` and `ru`.
