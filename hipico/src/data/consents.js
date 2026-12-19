// STEP-98: consent forms — what each rider has signed, what's missing, and how to show a document.
import { CONSENT_DOCS } from './consentDocs.js'

/** The documents as rows (the live app loads them from the database; the demo uses consentDocs.js). */
const DEMO_DOCS = CONSENT_DOCS.map((d) => ({
  id: d.id, version: d.version, scope: d.scope, required: d.required, renewMonths: d.renewMonths,
  titleEs: d.es.title, bodyEs: d.es.body, titleEn: d.en.title, bodyEn: d.en.body, active: true,
}))
export const consentDocs = (s) => {
  const rows = s.consentDocs?.length ? s.consentDocs : DEMO_DOCS
  const latest = new Map()
  for (const d of rows) if (d.active !== false && (!latest.get(d.id) || latest.get(d.id).version < d.version)) latest.set(d.id, d)
  return ['responsiva', 'ficha', 'imagen'].map((id) => latest.get(id)).filter(Boolean)
}
export const docText = (doc, lang) => ({ title: lang === 'en' ? doc.titleEn : doc.titleEs, body: lang === 'en' ? doc.bodyEn : doc.bodyEs })
export const docRow = (s, id, version) => (s.consentDocs?.length ? s.consentDocs : DEMO_DOCS).find((d) => d.id === id && d.version === version)

const monthsAgo = (iso, n) => { const d = new Date(); d.setMonth(d.getMonth() - n); return new Date(iso) < d }

/** One rider: each current document with its latest signature and status ('signed' · 'pending' · 'renew' · 'new'). */
export function riderConsents(s, riderId) {
  const sigs = (s.consentSignatures || []).filter((x) => x.riderId === riderId).sort((a, b) => b.signedAt.localeCompare(a.signedAt))
  return consentDocs(s).map((doc) => {
    const last = sigs.find((x) => x.documentId === doc.id)
    const current = sigs.find((x) => x.documentId === doc.id && x.version === doc.version)
    const status = !last ? 'pending' : !current ? 'new' : doc.renewMonths && monthsAgo(current.signedAt, doc.renewMonths) ? 'renew' : 'signed'
    return { doc, signature: current || last || null, status }
  })
}
/** Required documents still to sign (or renew) for a rider. */
export const missingConsents = (s, riderId) => riderConsents(s, riderId).filter((c) => c.doc.required && c.status !== 'signed')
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
