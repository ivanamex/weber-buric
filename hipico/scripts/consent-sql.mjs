// STEP-98: prints the SQL that inserts the consent documents from src/data/consentDocs.js (paste into a migration).
import { CONSENT_DOCS } from '../src/data/consentDocs.js'
const q = (s) => { if (s.includes('$doc$')) throw new Error('bad text'); return '$doc$' + s + '$doc$' }
console.log(CONSENT_DOCS.map((d) => `insert into consent_documents (id, version, scope, required, renew_months, title_es, body_es, title_en, body_en)
values ('${d.id}', ${d.version}, '${d.scope}', ${d.required}, ${d.renewMonths}, ${q(d.es.title)}, ${q(d.es.body)}, ${q(d.en.title)}, ${q(d.en.body)})
on conflict (id, version) do nothing;`).join('\n\n'))
