# STEP-83M: Feedback round (18 Dec, evening)

Ivana keeps adding items here; build when she says "do STEP-83M".

## 1. ¿Dudas? card: drop "Llamar"
- Remove the Llamar option from `.pask` in Clases y precios (`OnePage.jsx`). From a WhatsApp chat people can also call, so the call option is redundant.
- Two options remain: **WhatsApp** (with the number) and **Escríbenos**. Side by side on a computer, stacked on phones; both stay the same height.
- Remove the unused `site.prices.call` text.
- The phone number stays in the footer/contact for anyone who wants it.

## 2. Pensión: open with who it is for
- Add a first line to `site.boarding.intro`, before the feeding text, so anyone with a horse, or thinking of getting one, knows this is the place to keep it:
  - ES: "¿Ya tienes caballo o estás pensando en tener uno? Aquí, en la Riviera Maya, tiene su casa." Then the current text: "Cuidamos a tu caballo como al nuestro…"
  - EN: "Already have a horse, or thinking of getting one? Here in the Riviera Maya, it has a home." Then "We look after your horse like our own…"
- The first line is a little bolder (600) than the rest of the intro.
- The words "pensión para caballos en la Riviera Maya" also go in the Pensión section's SEO text (prerendered page description/heading where Codex's STEP-84 set them), since that's what people search for.

## Check
- Clases y precios at 1920, 1440 and 390 px: no empty third slot, nothing overflows.
- Build, `check:seo`, `check:hover`.
