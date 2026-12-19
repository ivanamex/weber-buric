# STEP-98: consent forms signed in the app (once per rider)

Ivana (18 Dec): families sign the consent forms once, in the app. Best practice researched (Mexican law + equestrian clubs' waivers).

## What the law and practice say
- An electronic signature binds like a handwritten one when the consent is express and tied to the document (Código Civil Federal art. 1803, Código de Comercio art. 89).
- Health data (allergies, conditions, medication, blood type) are sensitive data: express **written** consent, by handwritten or electronic signature (LFPDPPP 2025, art. 8).
- A minor can't sign: the mother, father or legal guardian signs for each rider under 18; an adult rider signs his own.
- A waiver never covers the club's own negligence or intent, and abusive clauses are void under consumer law: the text accepts the sport's inherent risks, it doesn't promise the club is never responsible. A lawyer should read the final wording.
- Clubs ask for: risks accepted, rules followed (helmet, boots, instructor's word), fitness declared, medical info + emergency contacts, permission for first aid and hospital transfer, photo use as a separate yes/no.

## Documents (outline, to agree before the full text)
1. **Carta responsiva y aceptación de riesgos** (per rider): the activity, its inherent risks, safety rules, fitness declaration, the signer's responsibility, limits (club negligence not waived), valid for all classes, camps and Pony Friday.
2. **Ficha médica y autorización de emergencia** (per rider): blood type, allergies, conditions, medication, insurance (optional), 2 emergency contacts; permission for first aid and transfer to the nearest hospital; costs; consent for this sensitive data. Asked to confirm every 12 months.
3. **Uso de imagen** (per rider): Sí / No for photos and video on the club's social media and website; can be changed any time in the app.
4. **Reglamento del club** (per family): only once Mara gives the rules (not invented).

## How signing works
- After sign-up (and for existing families on next open), the app shows "Firmas pendientes" per rider. Each document: full text → tick "He leído y acepto" → type full name → sign with a finger → Firmar.
- Saved per signature: document + version + SHA-256 of the exact text, rider, signer name, relationship (madre / padre / tutor / el propio jinete), drawn signature, date-time, account email, IP, device. Never edited; a new version asks to sign again.
- A copy: "Ver y descargar" (PDF from the browser) in Más → Documentos.
- At the club: management opens a rider's pending forms on the club's tablet ("Firmar en el club") for families without the app.
- Management: Familias → each rider shows signed / pending; a list of everyone pending; the signed document with its record.
- Booking: blocked until the rider has a signed responsiva and ficha médica (Ajustes switch "Pedir firmas antes de reservar", on by default). Enforced in the database (a booking trigger), so no screen can skip it; management bookings and the website's own flow are not blocked.
- Identification: a photo of the signer's INE o pasaporte, once per signer (foreign families have no INE); private, only management sees it.

## Decided (Ivana, 18 Dec)
Documents 1–3 now (4 when Mara sends her rules) · booking blocked until signed · finger signature + full name + INE o pasaporte photo · sign once, again only when a text changes; ficha médica confirmed every 12 months.

## Check
- Sign as parent for a minor and as an adult rider; a second rider; re-sign after a version change; demo and live; RLS: a family sees only its own signatures; check:seo, hover audit, screenshots 390 / 1440.
