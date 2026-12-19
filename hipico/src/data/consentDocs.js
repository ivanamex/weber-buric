// STEP-98: the consent documents families sign in the app, version 1. The database holds the same texts
// (migration 20261230_consents.sql, generated from this file by scripts/consent-sql.mjs); the demo reads them here.
// A change of wording = a new version (both here and in a new migration), and families sign again.
// Body format: paragraphs separated by a blank line; "## " starts a heading; "- " starts a list item.
// Wording reviewed by: pending (Mara + a lawyer before launch).

const SIGN_ES = `## Firma electrónica
Firmo este documento por medios electrónicos, con mi nombre completo, mi firma trazada en la pantalla y una foto de mi identificación. Reconozco que esta firma y los datos que la acompañan (fecha y hora, correo de mi cuenta, dispositivo y dirección de internet) tienen la misma validez que mi firma autógrafa (Código Civil Federal, art. 1803; Código de Comercio, art. 89). Puedo ver y descargar una copia en la app en cualquier momento.

## Ley aplicable
Este documento se rige por las leyes de México. Si existe alguna diferencia entre la versión en español y su traducción, prevalece la versión en español.`

const SIGN_EN = `## Electronic signature
I sign this document electronically, with my full name, my signature drawn on the screen and a photo of my ID. I acknowledge that this signature and the data recorded with it (date and time, my account's email, device and internet address) have the same validity as my handwritten signature (Mexican Federal Civil Code, art. 1803; Commercial Code, art. 89). I can view and download a copy in the app at any time.

## Governing law
This document is governed by the laws of Mexico. If the Spanish version and this translation differ, the Spanish version prevails.`

export const CONSENT_DOCS = [
  {
    id: 'responsiva', version: 1, scope: 'rider', required: true, renewMonths: 0,
    es: {
      title: 'Carta responsiva y aceptación de riesgos',
      body: `Quien firma declara que es el propio jinete, mayor de edad, o la madre, el padre o el tutor legal del jinete menor de edad nombrado en este documento, con facultad para firmar por él.

## La actividad
El jinete participa en clases de equitación, prácticas, campamentos, Pony Friday, competencias y demás actividades con caballos que organiza Hípico Riviera Maya, en sus instalaciones de Paamul o fuera de ellas (en adelante, "las actividades").

## Riesgos propios de la equitación
Entiendo que montar y convivir con caballos tiene riesgos que existen aunque todos actúen con cuidado. El caballo es un animal con reacciones propias: puede asustarse, patear, morder, pisar, girar, detenerse o arrancar de golpe, y el jinete puede caer. Estos riesgos pueden causar golpes, fracturas e incluso lesiones graves. Acepto los riesgos propios de la actividad.

## Reglas de seguridad
El jinete:
- usa casco de equitación abrochado siempre que esté montado, calzado cerrado con tacón y el equipo que el club o el instructor le indiquen;
- sigue en todo momento las indicaciones del instructor y del personal del club;
- no monta, no entra a los corrales ni se acerca a los caballos sin autorización del personal;
- avisa al instructor si se siente mal, tiene dolor o tiene miedo.

## Estado de salud
Declaro que el jinete está en condiciones de salud para montar a caballo y que la ficha médica que entrego en la app es verdadera y completa. Me comprometo a avisar al club de cualquier cambio.

## Responsabilidad
Asumo los riesgos propios de la equitación descritos arriba y la responsabilidad por los daños que el jinete cause por no seguir las reglas o las indicaciones del personal. Esta carta no libera al club de su responsabilidad cuando un daño se deba a su propia negligencia, falta de cuidado o dolo, ni limita los derechos que la ley me reconoce como consumidor.

## Vigencia
Esta carta vale para todas las actividades del jinete en el club mientras sea alumno, hasta que el club publique una nueva versión y se firme de nuevo.

${SIGN_ES}`,
    },
    en: {
      title: 'Release and acceptance of risks',
      body: `The signer declares that they are the rider, of legal age, or the mother, father or legal guardian of the minor rider named in this document, with authority to sign on their behalf.

## The activity
The rider takes part in riding lessons, practice, camps, Pony Friday, competitions and other activities with horses organised by Hípico Riviera Maya, at its premises in Paamul or elsewhere (the "activities").

## Risks inherent to riding
I understand that riding and being around horses carries risks that exist even when everyone acts with care. A horse is an animal with its own reactions: it can take fright, kick, bite, step on someone, turn, stop or bolt, and the rider can fall. These risks can cause bruises, fractures and even serious injuries. I accept the risks inherent to the activity.

## Safety rules
The rider:
- wears a fastened riding helmet whenever mounted, closed shoes with a heel and the equipment the club or the instructor asks for;
- follows the instructions of the instructor and the club's staff at all times;
- does not ride, enter the paddocks or approach the horses without the staff's permission;
- tells the instructor if they feel unwell, are in pain or are afraid.

## Health
I declare that the rider is in good enough health to ride and that the medical form I give in the app is true and complete. I will tell the club about any change.

## Responsibility
I accept the risks inherent to riding described above and responsibility for any damage the rider causes by not following the rules or the staff's instructions. This release does not free the club from responsibility when damage is due to its own negligence, lack of care or intent, nor does it limit my rights as a consumer under the law.

## Validity
This release covers all the rider's activities at the club while they are a student, until the club publishes a new version and it is signed again.

${SIGN_EN}`,
    },
  },
  {
    id: 'ficha', version: 1, scope: 'rider', required: true, renewMonths: 12,
    es: {
      title: 'Ficha médica y autorización de emergencia',
      body: `Quien firma (el jinete mayor de edad, o su madre, padre o tutor legal) declara que los datos de salud y los contactos de emergencia de esta ficha son verdaderos y completos.

## Autorización de emergencia
Si el jinete sufre un accidente o se siente mal durante una actividad, autorizo al personal de Hípico Riviera Maya a darle primeros auxilios, a llamar a los servicios de emergencia y a trasladarlo al hospital o clínica más cercano, y autorizo al personal médico a darle la atención urgente que necesite si no logran comunicarse conmigo a tiempo. El club me avisará de inmediato a mí o a los contactos de emergencia. Los gastos médicos y de traslado corren por mi cuenta o por la de mi seguro.

## Datos sensibles
Doy mi consentimiento expreso para que Hípico Riviera Maya trate estos datos de salud, que la ley considera datos personales sensibles (Ley Federal de Protección de Datos Personales en Posesión de los Particulares, art. 8), solo para cuidar al jinete y atender emergencias. Los ven únicamente la dirección del club y, cuando hace falta, el instructor a cargo. Se guardan mientras el jinete sea alumno y se borran cuando deja de serlo, salvo lo que la ley obligue a conservar. Puedo pedir verlos, corregirlos o borrarlos como explica el aviso de privacidad del club.

## Actualización
Me comprometo a actualizar esta ficha en la app si algo cambia. La app me pedirá confirmarla cada 12 meses.

${SIGN_ES}`,
    },
    en: {
      title: 'Medical form and emergency authorisation',
      body: `The signer (the adult rider, or their mother, father or legal guardian) declares that the health information and emergency contacts in this form are true and complete.

## Emergency authorisation
If the rider has an accident or feels unwell during an activity, I authorise Hípico Riviera Maya's staff to give first aid, call the emergency services and take the rider to the nearest hospital or clinic, and I authorise the medical staff to give the urgent care needed if I cannot be reached in time. The club will tell me or the emergency contacts at once. Medical and transport costs are mine or my insurer's.

## Sensitive data
I give my express consent for Hípico Riviera Maya to process this health information, which Mexican law treats as sensitive personal data (Federal Law on the Protection of Personal Data Held by Private Parties, art. 8), only to look after the rider and handle emergencies. Only the club's management and, when needed, the instructor in charge see it. It is kept while the rider is a student and deleted when they stop, except what the law requires to be kept. I can ask to see, correct or delete it as the club's privacy notice explains.

## Updates
I will update this form in the app if anything changes. The app will ask me to confirm it every 12 months.

${SIGN_EN}`,
    },
    // The form's fields (answers saved with the signature).
    fields: ['bloodType', 'allergies', 'conditions', 'medication', 'notes', 'insurance', 'contact1', 'contact2'],
  },
  {
    id: 'imagen', version: 1, scope: 'rider', required: false, renewMonths: 0,
    es: {
      title: 'Uso de imagen',
      body: `Hípico Riviera Maya toma fotos y videos de clases, competencias y eventos para mostrar la vida del club.

## Mi elección
Con la opción que marco abajo, autorizo o no autorizo que se publiquen fotos o videos en los que aparezca el jinete en las redes sociales del club, su sitio web y su material impreso, sin pago y solo para mostrar las actividades del club. El club no publica el nombre completo de un menor de edad junto a su imagen.

## Cambiar de opinión
Puedo cambiar mi elección cuando quiera en la app. El cambio vale para las publicaciones nuevas, y el club retira, en lo posible, las que ya estén en sus propias cuentas.

${SIGN_ES}`,
    },
    en: {
      title: 'Use of image',
      body: `Hípico Riviera Maya takes photos and videos of lessons, competitions and events to show the club's life.

## My choice
With the option I tick below, I do or do not authorise the publication of photos or videos showing the rider on the club's social media, website and printed material, without payment and only to show the club's activities. The club never publishes a minor's full name next to their image.

## Changing my mind
I can change my choice at any time in the app. The change applies to new posts, and the club takes down, where possible, those already on its own accounts.

${SIGN_EN}`,
    },
    fields: ['allow'],
  },
]

export const RELATIONS = ['self', 'mother', 'father', 'guardian']
export const currentDoc = (id) => CONSENT_DOCS.filter((d) => d.id === id).sort((a, b) => b.version - a.version)[0]
