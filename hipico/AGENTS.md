# Instructions for coding agents (Codex, Claude Code)

This folder is the Hípico Riviera Maya website + app. The repo root is a different site (Weber-Buric Real Estate): don't touch it when working here.

## Before any work
1. Read `CLAUDE.md` (project notes: stack, palette, code map, every rule) and `RUN-ORDER.md` (what comes next).
2. Ivana says **"do STEP-XX"**: open `steps/STEP-XX.md` and follow `steps/README.md`. Build exactly that step, nothing else. Nothing gets built without a written step.
3. Club data Ivana sends (horse and staff photos, names, details) is logged in `data/horses.md`, `data/team.md` and `data/gallery.md`, with the files in `public/img/horses/club/` and `public/img/team/club/`. Use them as those files say; don't invent data for the live app.

## When done
Run `npm run build` and `npm run check:hover`, push to `main`, mark the step done in `RUN-ORDER.md`, add it to the Status in `CLAUDE.md`, and give Ivana a 3-line summary plus what to check in the browser. Then wait for her "ok".
