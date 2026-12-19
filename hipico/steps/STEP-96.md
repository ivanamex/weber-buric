# STEP-96: cookies, measurement, Google Ads and Search Console, built and switched off

Same as Eco Tours STEP-149, cut to what the club needs. Everything is built now and stays off until each account's ID exists. Connecting later = set the value in Vercel and redeploy, no code change.

**Rules**
- Public IDs in Vercel env: `VITE_GA4_ID`, `VITE_GADS_ID`, `VITE_GADS_LEAD_LABEL`, `VITE_CLARITY_ID`, `VITE_GSC_VERIFICATION`.
- A tool with no value loads nothing and sends nothing. Secrets never in the repo or the browser.
- Public site only. The family app and the back office load no tags.

## 1. Cookie consent (before any tag)
- Our own light banner (port of Eco Tours `consent.ts` / `consent-runtime.ts`), no third-party service.
- Aceptar and Rechazar equally visible, plus Elegir: Medición and Publicidad separately. ES/EN/FR/RU, remembered, reopened from "Cookies" in the footer legal line.
- Google Consent Mode v2: analytics_storage, ad_storage, ad_user_data, ad_personalization denied until accepted.
- Analytics and Clarity load with Medición; Google Ads with Publicidad.

## 2. Aviso de privacidad (new page, 4 languages)
- Required in Mexico (LFPDPPP) because the contact form and enrolment collect names, phones and emails.
- Who is responsible (Hípico Riviera Maya, contact email), what data, why, how to ask for access/correction/deletion (ARCO), each cookie tool and what it measures.
- Linked from the footer legal line and under the contact forms. Ivana reviews the wording; the legal owner's name comes from Mara (left out until we have it).

## 3. Measurement
- **GA4:** page views (SPA route changes), language, `generate_lead` for: contact form sent, WhatsApp trial click, enrolment sent; `view_item` on shop products, `begin_checkout`/`purchase` on shop orders and paid enrolments (sent once, never on reload).
- **Google Ads conversion** (`VITE_GADS_ID` + `VITE_GADS_LEAD_LABEL`): the same leads; enhanced conversions with the hashed email/phone, Publicidad consent only.
- **Microsoft Clarity:** heatmaps and recordings, Medición only, form fields masked.
- **Where each lead came from:** first touch kept for the visit (utm_*, gclid, landing page) and saved with contact messages and enrolments (one migration). Back office shows it on the message.

## 4. Search Console and SEO
- Verification meta from `VITE_GSC_VERIFICATION` (or DNS); sitemap with all 4 languages submitted once the final domain is set (SITE_URL / SITE_INDEX=1, waits for Mara).
- Robots stays noindex on the vercel.app address until then.

## 5. Back office: Ajustes → Integraciones (Spanish only)
- One row per tool: Conectado / No conectado, and what it needs.

## Check
- No values set: no tag loads, nothing sent, the banner still asks.
- Test IDs on a preview: Rechazar loads nothing; Aceptar loads GA4 + Clarity; Publicidad adds Ads; a contact message sends one `generate_lead`.
- A visit with UTMs + gclid: the message stores them.
- check:seo, hover audit, screenshots of the banner at 1440 / 390 in 4 languages.
