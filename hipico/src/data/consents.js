// STEP-98: consent forms — what each rider has signed, what's missing, and how to show a document.
import { CONSENT_DOCS } from './consentDocs.js'

/** The documents as rows (the live app loads them from the database; the demo uses consentDocs.js). */
const DEMO_DOCS = CONSENT_DOCS.map((d) => ({
  id: d.id, version: d.version, scope: d.scope, required: d.required, renewMonths: d.renewMonths,
  titleEs: d.es.title, bodyEs: d.es.body, titleEn: d.en.title, bodyEn: d.en.body, active: true,
}))
export const allConsentRows = (s) => (s.consentDocs?.length ? s.consentDocs : DEMO_DOCS)
const ORDER = ['responsiva', 'ficha', 'imagen']
/** The latest version of each document; `all` includes paused ones (management). */
export const consentDocs = (s, { all = false } = {}) => {
  const latest = new Map()
  for (const d of allConsentRows(s)) if (!latest.get(d.id) || latest.get(d.id).version < d.version) latest.set(d.id, d)
  return [...latest.values()].filter((d) => all || d.active !== false)
    .sort((a, b) => (ORDER.indexOf(a.id) + 1 || 99) - (ORDER.indexOf(b.id) + 1 || 99) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')))
}
export const BUILTIN_DOCS = ORDER
export const docText = (doc, lang) => ({ title: lang === 'en' ? doc.titleEn : doc.titleEs, body: lang === 'en' ? doc.bodyEn : doc.bodyEs })
export const docRow = (s, id, version) => allConsentRows(s).find((d) => d.id === id && d.version === version)

const monthsAgo = (iso, n) => { const d = new Date(); d.setMonth(d.getMonth() - n); return new Date(iso) < d }

const withStatus = (doc, sigs) => {
  const last = sigs.find((x) => x.documentId === doc.id)
  const current = sigs.find((x) => x.documentId === doc.id && x.version === doc.version)
  const status = !last ? 'pending' : !current ? 'new' : doc.renewMonths && monthsAgo(current.signedAt, doc.renewMonths) ? 'renew' : 'signed'
  return { doc, signature: current || last || null, status }
}
const bySigned = (a, b) => b.signedAt.localeCompare(a.signedAt)
/** Family-wide documents (signed once per family). */
export function familyConsents(s, familyId) {
  const sigs = (s.consentSignatures || []).filter((x) => x.familyId === familyId && !x.riderId).sort(bySigned)
  return consentDocs(s).filter((d) => d.scope === 'family').map((doc) => withStatus(doc, sigs))
}
/** One rider: each current per-rider document with its latest signature and status ('signed' · 'pending' · 'renew' · 'new'). */
export function riderConsents(s, riderId) {
  const sigs = (s.consentSignatures || []).filter((x) => x.riderId === riderId).sort(bySigned)
  return consentDocs(s).filter((d) => d.scope !== 'family').map((doc) => withStatus(doc, sigs))
}
/** Required documents still to sign (or renew) for a rider: its own and its family's. */
export const missingConsents = (s, riderId) => {
  const rider = (s.riders || []).find((r) => r.id === riderId)
  return [...riderConsents(s, riderId), ...(rider ? familyConsents(s, rider.familyId) : [])].filter((c) => c.doc.required && c.status !== 'signed')
}
export const consentsRequired = (s) => s.settings?.consentsRequired !== false
/** Riders of a family with something required still to sign. */
export const familyConsentGaps = (s, familyId) => (s.riders || []).filter((r) => r.familyId === familyId && r.active !== false)
  .map((r) => ({ rider: r, missing: missingConsents(s, r.id) })).filter((x) => x.missing.length)

/** The body as blocks: headings (## ), list items (- ), paragraphs. */
export function docBlocks(body) {
  const out = []
  for (const line of String(body || '').split('\n')) {
    const l = line.trimEnd()
    if (!l.trim()) { out.push({ t: 'gap' }); continue }
    if (l.startsWith('## ')) out.push({ t: 'h', text: l.slice(3) })
    else if (l.startsWith('- ')) {
      const prev = out[out.length - 1]
      if (prev?.t === 'ul') prev.items.push(l.slice(2)); else out.push({ t: 'ul', items: [l.slice(2)] })
    } else {
      const prev = out[out.length - 1]
      if (prev?.t === 'p') prev.text += ' ' + l; else out.push({ t: 'p', text: l })
    }
  }
  return out.filter((b) => b.t !== 'gap')
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}
