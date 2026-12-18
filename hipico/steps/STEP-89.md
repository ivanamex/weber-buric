# STEP-89: Blog / knowledge base ("Aprende")

Goal: a real knowledge base for riders and horse owners in the Riviera Maya. Each post is researched from solid sources (veterinary schools, breed associations, the FEI, the Federación Ecuestre Mexicana). Each one is tied to the club (its horses, Mara's feeding routine, the Paamul heat) and ends with a step: classes, pensión or WhatsApp.

## Rules
- Spanish first, English version of each post.
- Health posts (cólicos, calor, cascos, vacunas) are read by Mara or her vet before going live. Each ends with a "when to call the vet" box.
- Sources are listed at the end of each post.
- Photos:
  - real club photos first;
  - our own diagrams and infographics;
  - generated images only where no real photo can exist.
  - Third-party images are never copied: e.g. the HappyLoop breeds chart is a reference only. We draw our own, in cm.
- Measurements in cm and kg (hands only in brackets where riders expect them).

## Build
- `/aprende` (ES) · `/en/learn`: list with category filters plus one page per post, prerendered (STEP-84) with Article + BreadcrumbList schema and its own title/description.
- Posts as markdown files in `content/aprende/` (front matter: title, description, category, photo, sources, reviewed_by). They can move to the back office later.
- Footer and Más menu link "Aprende". Posts link to each other and to the section they relate to.

## First 6 posts (Ivana picks the order)
1. Cólicos: señales, qué hacer mientras llega el veterinario, cómo prevenirlos
2. Razas de caballos: tamaños y carácter, con nuestra propia tabla comparativa en cm y los caballos del club
3. Alimentación: por qué nuestros caballos comen 7 veces al día
4. Cuidar un caballo en el calor de la Riviera Maya
5. Equitación inglesa y doma (vaquera/clásica): qué es cada una y cuál se practica en el club
6. Equipo del caballo: silla, montura inglesa vs. vaquera, cabezada, filete, protectores

## Next topics
Reglas y seguridad al montar · equipo del jinete (casco, chaleco, botas) · salto: alturas y categorías · cascos y herrado · vacunas y desparasitación · pelajes del caballo · lenguaje corporal del caballo · tu primera clase · qué buscar en una pensión · comprar tu primer caballo · equinoterapia · niños y caballos: desde qué edad.

## Check
- Each post: sources listed, facts checked against them, health posts marked reviewed.
- `check:seo` covers the new pages; build, `check:hover`.
