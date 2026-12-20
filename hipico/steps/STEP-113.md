# STEP-113 · /visitanos with some love

Asked by Ivana for Mara (exception to the feature freeze, 19 Dec).

## What
- **Header** (InnerPage, visit only): "En el corazón de la Riviera Maya, en Paamul, sobre la carretera federal 307. Fácil de encontrar." + drive-time chips (`VISIT_TIMES`): Puerto Aventuras 5 min · Akumal 15 min · Playa del Carmen 20 min · Tulum 35 min · Aeropuerto de Cancún 1 h (road distances checked 19 Dec 2026; Paamul ≈ 21 km south of central Playa, ≈ 46 km / 34 min from Tulum).
- **Fácil de llegar**: the route video's portrait thumbnail (play button, 1:01) beside 3 steps (307 to km 273 · towards Rancho San Francisco · the dirt road to the entrance), "¿Dudas? Mira el video…", **Ver el video** (opens the STEP-112 pop-up) and **Abrir en Google Maps**.
- **Contact panel beside a smaller map** (no more full-width map on this page); stacked on phones: route, contact, map.
- The home section Visítanos is unchanged. Four languages (`site.visitPage.*`).

## To confirm with Mara
Steps 2–3 come from the address ("int. Rancho San Francisco") and the video; she checks the wording. The home hero says "a 15 minutos de Playa del Carmen", this page 20 min from central Playa.

## Round 2 (19 Dec)
- Header photo: `public/img/visit/jungle-road.webp` (generated mood image: the view from the saddle on a jungle road; Gemini 21:9 version with the head and neck, 2400×1029), `objectPosition` 50% 62% so the head stay in the frame (`page.position` in routes.js, read by InnerPage). Alt `site.alt.jungleRoad`.
- The route video is cropped below the map image Mara had pasted on top (464×556); new poster from the drive.
