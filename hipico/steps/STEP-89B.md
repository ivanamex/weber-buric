# STEP-89B: Blog with the Eco Tours structure, called "Blog"

Ivana, 18 Dec: "Aprende" is unclear (learn to ride?). Say plainly what it is. Same post structure as the Eco Tours blog.

## Name
- Menu, crumbs, footer: **Blog** (ES and EN).
- Paths `/blog` and `/en/blog`; posts at `/blog/<slug>` and `/en/blog/<slug>`. `/aprende/*` and `/en/learn/*` redirect there (vercel.json).
- Index h1: "Blog: todo sobre caballos" / "Blog: all about horses".
- Index lead: "Guías para jinetes y dueños de caballos: razas, alimentación, salud, equipo y estilos de monta. Escritas en el club, con fuentes de veterinarios y federaciones ecuestres."

## Index (as Eco Tours)
Hero, then:
1. **Lo más reciente**: the newest post as one wide card.
2. **Explora por tema**: topic chips.
3. The grid of the rest.

## Post page (as Eco Tours)
1. **Opening**: the cover photo, full width. Under it, a dark band with:
   - crumbs "Blog / <tema>";
   - the h1;
   - the date · "X min de lectura".
2. **Reading progress bar** under the menu.
3. **Two columns on a computer (≥ 1040 px)**:
   - left, a sticky **"En este artículo"** table of contents (posts with 3+ sections);
   - right, the article.
   - On phones the table of contents sits above the article, folded.
4. **Club card inside the article**, before the second section:
   - care and health posts show **Pensión** (Preguntar por la pensión → WhatsApp);
   - the rest show **Clase muestra** ($250, Agenda tu clase muestra → the booking sheet).
5. **Tail**:
   - the same card, bigger;
   - **Comparte** (WhatsApp, Facebook, copiar enlace);
   - sources;
   - **Sigue leyendo** (3 related posts).
- The inner-page trial band and the "También te puede interesar" block don't repeat on posts.

## Check
- The blog index and one post at 1440 and 390 px: no overflow, the table of contents works, the progress bar moves.
- Old /aprende links redirect.
- Build, `check:seo`, `check:hover`.
