# STEP-111 · Comunidad: Mara's club-day video in the film strip

Asked by Mara (exception to the feature freeze, 19 Dec). Parents' consent for the children in the video: confirmed by Mara.

## What
- Section 08 is now **Comunidad** (EN Community, FR Communauté, RU Сообщество): nav, side number and footer map. Title: "Nuestro club, nuestra familia, nuestra comunidad" in all four languages.
- Anchors: #comunidad · #community · #communaute · #soobshchestvo. The old #familias anchors are dropped; the site is not indexed yet.
- Mara's video (vertical 480×848, 30 s, silent) is the **first item of the film strip** on every device: it plays muted in its tile while on screen, a tap opens it full screen in the lightbox with controls. Same video on phone and computer.
- Files: `public/video/club-life.mp4` (the original video stream, audio track removed, faststart) and `club-life.webp` (poster). `GALLERY_CLIPS` entry with `lead: true`.

## Not changed
- The hero keeps its three clips (`/video/hero-1-jump`, `hero-2-face`, `hero-3-kids`). The 480 px vertical video would be blurry and cropped as a full-width hero; no AI regeneration of footage with real children.
- Later: landscape footage from Yannick could replace the hero clips.

## Check
`npm run build`, `npm run check:seo`, the strip at 390 and 1440, the lightbox playing the video.
