# STEP-112 · The route video: how to get to the club

Asked by Mara (exception to the feature freeze, 19 Dec): families get lost with the map link alone; she shares a video of the drive.

## What
- `public/video/como-llegar.mp4` (Mara's video, vertical 464×832, 1 min, silent; re-encoded to 30 fps, about 7 MB) + `como-llegar.webp` poster.
- `src/site/RouteVideo.jsx`: one pop-up for the whole site (mounted in SiteLayout): the video with controls, autoplay muted, title "Cómo llegar al club", one line, **Compartir** (the phone's share sheet, otherwise copies the link) and **WhatsApp** (any chat, with the link). Esc, the scrim and × close it; focus returns.
- Opens from: "Ver el video del camino (1 min)" under "Cómo llegar" in Visítanos (home section and the /visitanos page), and the same line in the footer's Contacto.
- **Shareable links** (vercel.json, 307): /como-llegar · /en/directions · /fr/itineraire · /ru/kak-dobratsya → the visit page with `?video=como-llegar`, which opens the pop-up; closing it removes the parameter. Share uses the short link in the page's language.
- Four languages (`site.route.*`). The Google Maps link stays as it is.

## Check
`npm run build`, `npm run check:seo`, the pop-up at 390 and 1440, opening from both links and from `/visitanos?video=como-llegar`.
