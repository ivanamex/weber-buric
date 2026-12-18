# STEP-83I: Social in the footer (Facebook link + Instagram reels strip)

Ivana, 18 Dec.

## 1. Links
- Facebook: `CONTACT.facebook` = `https://www.facebook.com/share/1JoauGRbNt/`. That's Ivana's share link; swap it for the page's own address (facebook.com/<page>) once known.
- Instagram (confirmed by Ivana, 18 Dec): `https://www.instagram.com/hipicorivieramayaq.roo/`, handle `@hipicorivieramayaq.roo`. Fix `instagram` + `instagramHandle` in `content.js` (the old `hipicoriveramaya` is wrong); JSON-LD `sameAs` follows.

## 2. "Síguenos" strip above the footer slogan
- A row of the club's latest Instagram posts and reels (6 on a computer, scrolling sideways on phones), 3:4 tiles with the site's radius and shadow. Reels show a small play mark.
- The heading "Síguenos en Instagram" + the handle, and a "Ver en Instagram" button.
- A tile opens the post on Instagram in a new tab (no embedded player: lighter and private).
- Hover is level 2: lift + shadow; the reel's play mark turns mustard.
- **Source:** a JSON feed fetched at build and refreshed in the browser, never blocking the page. The source depends on Ivana's choice:
  - **A) Behold Starter**, $10/month: 50 posts, updated hourly, no logo. Env `BEHOLD_FEED_URL`.
  - **B) Instagram Graph API**: free, but needs the club's Instagram as a Business/Creator account linked to the Facebook page, plus a Meta app and a long-lived token refreshed every 60 days (a cron in `api/`). Env `IG_TOKEN`.
- With no source set, or the feed down: the strip shows only the heading and the "Ver en Instagram" button. Never a broken box.
- Photos: Instagram's CDN URLs expire, so the build copies the 6 thumbnails into `public/img/social/` (WebP, 600 px).
- **TikTok:** only if the club has an account. TikTok's embeds are per video or a heavy profile iframe, so for now a TikTok icon link in the footer only.

## Check
- Build passes, and `check:hover` passes.
- No third-party script on the page (only fetches made at build or from `api/`).
