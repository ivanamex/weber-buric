# STEP-90: Site map in the footer

Ivana, 18 Dec: Blog, Visítanos and Equinoterapia sit hidden in the "Más" dropdown. The footer does nothing. Put a real site map there.

## Do
Above the logo row, in four columns (two on tablets, stacked on phones):
- **El club**: Inicio · Nosotros · Caballos · Visítanos.
- **Actividades**: Clases y precios · Competencias · Equinoterapia · Estimulación temprana · Pensión · Renta de caballo.
- **Blog**: the 4 newest posts by title, plus "Ver todo el blog".
- **Contacto**: WhatsApp (number) · Escríbenos · Instagram · Facebook · the address.

Rules:
- Column titles are small kicker headings; links are 16 px with the site's link hover (underline in mustard).
- Every link uses the same helpers as the bar (`topicPath`, `postPath`), so ES/EN (and later FR/RU) are right.
- The "Más" dropdown stays as it is.
- Bottom row unchanged: Descargar la app · Entrar · Acceso del club · legal.

## Check
- 1440, 1024 and 390 px; every link lands on the right page/section in ES and EN.
- `check:hover`, `check:seo`.
