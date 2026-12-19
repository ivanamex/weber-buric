# STEP-107: feature freeze, independent check, no AI traces in the product (builder: Codex)

Ivana (19 Dec): feature freeze. From now on only bug fixes until the soft launch; then a testing period with the first families.

## Rules for this step
- **No new features, no redesign, no copy rewrites beyond the fixes listed here.** If something looks like a feature, write it under "After launch" in the report instead of building it.
- Don't touch: `src/data/consentDocs.js` texts (legal review pending), prices in `src/data/prices.js`, the database migrations already applied (a fix = a new migration).
- Small commits, one bug per commit, message "Hípico QA: <what>".

## 1. No AI traces in what ships
The public site, the app and anything a visitor or the club can see or download must not mention AI tools or our working method.
- Built output (`dist/`), page source, HTML comments, meta tags, `public/` files, JSON served to the browser, console messages, error texts, PDF output, emails sent by `api/`: no "Claude", "ChatGPT", "Codex", "OpenAI", "Anthropic", "Gemini", "AI", "IA", "STEP-", "Ivana said", run-order or prompt text. Run `grep -rniE "claude|codex|chatgpt|openai|anthropic|gemini|STEP-" dist api public` after `npm run build` and clean what it finds (code comments that don't ship can stay).
- Visible copy in ES/EN/FR/RU: remove phrases that read machine-written (stock filler, "en el corazón de", "descubre", "sumérgete", em-dash chains, triple adjectives). Only phrasing fixes, same meaning.
- Keep the visible "Ilustración" label on the drawn images and drawings of horses without photos: it's honest labelling, not a trace to hide. Don't strip or edit image files.
- Repo working files (`AGENTS.md`, `CLAUDE.md`, `RUN-ORDER.md`, `steps/`, `REPORT.md`, `PITCH-MARA.md`, `docs/`) stay: they are the team's build documentation and don't ship.

## 2. Independent bug check
Test as a stranger would, with no knowledge of how it was built. Write everything in `docs/QA-REPORT.md` (one line per bug: page/screen · width · steps · what happens · what should happen · severity: blocker / major / minor), then fix blockers and majors.
- **Website**, every page in ES/EN/FR/RU at 390, 768, 1440: menu, language switch (opens the page at the top), anchors, blog (posts, contents rail, tack diagram tap), shop (filters, product, order form), team and horse cards (gallery swipe), Síguenos carousel, footer form, cookie card (Aceptar / Rechazar / Elegir / reopen), WhatsApp bar (phone) and floater (computer), Aviso de privacidad, 404, broken links and images, `npm run check:seo`, `npm run check:hover`.
- **Family app** (demo `/demo` → Familia, and live with a test family): sign up, riders, consent forms (sign, PDF download on iPhone and Android), booking blocked until signed then allowed, plan, packages, payments (transfer receipt upload, pay at club), shop, horse profile (boarded horse), install as app (`TEST-INSTALL.md`).
- **Back office** (demo → Dirección, and live): Resumen, Hoy, Horario, Caballos (64 real horses, filters), Equipo, Familias (+ Documentos button), Documentos (edit a document = new version, new document, pause, upload/replace/delete a file, expiry on Resumen), Firmas (sign at the club), Cobros, Nómina, Rentabilidad, Reportes, Mensajes, Tienda, Ajustes (consents switch, integrations list).
- **Data safety (live Supabase)**: a family can only see its own riders, payments, signatures and ID photos; the `ids` and `club-docs` buckets are not readable by other families or anonymously; anonymous visitors can't call admin functions.
- Accessibility basics: keyboard only through the site, focus visible, dialogs close with Esc, images have alt text.

## Done when
`docs/QA-REPORT.md` lists every bug found and what was fixed; no blocker or major left open; `npm run build`, `check:seo` and `check:hover` clean; RUN-ORDER updated. Give Ivana the list of what's left (minor) and anything that needs her or Mara.
