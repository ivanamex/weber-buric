# STEP-83M: Feedback round (18 Dec, evening)

Ivana keeps adding items here; build when she says "do STEP-83M".

## 1. ¿Dudas? card: drop "Llamar"
- Remove the Llamar option from `.pask` in Clases y precios (`OnePage.jsx`). From a WhatsApp chat people can also call, so the call option is redundant.
- Two options remain: **WhatsApp** (with the number) and **Escríbenos**. Side by side on a computer, stacked on phones; both stay the same height.
- Remove the unused `site.prices.call` text.
- The phone number stays in the footer/contact for anyone who wants it.

## Check
- Clases y precios at 1920, 1440 and 390 px: no empty third slot, nothing overflows.
- Build, `check:seo`, `check:hover`.
