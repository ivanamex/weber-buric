/**
 * STEP-96: cookie consent and the measurement tags, built and switched off until each account exists (port of
 * Eco Tours' consent.ts). A tool with no ID in Vercel loads nothing and sends nothing. With an ID, its tag still
 * loads only after the visitor says yes: Analytics and Clarity with "Medición", Google Ads with "Publicidad".
 * Google Consent Mode v2 starts with everything denied. Pure: no browser here.
 */
export const CONSENT_KEY = 'hrm-consent'
export const CONSENT_VERSION = 1
export const ATTRIBUTION_KEY = 'hrm-first-touch'
export const UTM_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid']

/** The public IDs, from Vercel (VITE_…): empty means not connected. */
export const TAG_IDS = {
  ga4: (import.meta.env?.VITE_GA4_ID || '').trim(),
  gads: (import.meta.env?.VITE_GADS_ID || '').trim(),
  gadsLabel: (import.meta.env?.VITE_GADS_LEAD_LABEL || '').trim(),
  clarity: (import.meta.env?.VITE_CLARITY_ID || '').trim(),
  gsc: (import.meta.env?.VITE_GSC_VERIFICATION || '').trim(),
}

/** A remembered choice, or null when the visitor has not chosen (or chose under an older banner). */
export function readChoice(raw) {
  if (!raw) return null
  try {
    const c = JSON.parse(raw)
    if (c.v !== CONSENT_VERSION || typeof c.measurement !== 'boolean' || typeof c.ads !== 'boolean') return null
    return { v: CONSENT_VERSION, measurement: c.measurement, ads: c.ads, at: String(c.at ?? '') }
  } catch { return null }
}

export const makeChoice = (measurement, ads, now = new Date()) => ({ v: CONSENT_VERSION, measurement, ads, at: now.toISOString() })

/** Google Consent Mode v2: denied until the visitor accepts; Medición and Publicidad separately. */
export function consentState(choice) {
  const m = choice?.measurement ? 'granted' : 'denied'
  const a = choice?.ads ? 'granted' : 'denied'
  return { analytics_storage: m, ad_storage: a, ad_user_data: a, ad_personalization: a }
}

/** Which tags may load now: an ID set and the visitor's yes. */
export const tagsToLoad = (choice, ids) => ({
  ga4: Boolean(ids.ga4 && choice?.measurement),
  ads: Boolean(ids.gads && choice?.ads),
  clarity: Boolean(ids.clarity && choice?.measurement),
})

const clean = (v, max = 200) => (typeof v === 'string' ? v.trim().replace(/[\u0000-\u001f]/g, '').slice(0, max) : '')

/** The visit's first touch: the first page, its UTM tags and Google Ads click id. A later page never replaces it. */
export function firstTouch(existing, url, referrer = '') {
  if (existing && existing.landing_page) return existing
  const out = { landing_page: clean(url.pathname, 300) || '/' }
  for (const f of UTM_FIELDS) { const v = clean(url.searchParams.get(f) ?? ''); if (v) out[f] = v }
  const ref = clean(referrer, 200)
  if (ref && !ref.startsWith(url.origin)) out.referrer = ref
  return out
}

/** What the forms send, checked on the server too: known fields only, short plain text. */
export function parseAttribution(raw) {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  for (const f of [...UTM_FIELDS, 'landing_page', 'referrer']) {
    const v = clean(raw[f], f === 'landing_page' ? 300 : 200)
    if (v && (f !== 'landing_page' || v.startsWith('/'))) out[f] = v
  }
  return out
}

/** Email and phone as enhanced conversions want them before hashing. */
export const normaliseEmail = (email) => String(email || '').trim().toLowerCase()
export function normalisePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return ''
  if (String(phone).trim().startsWith('+')) return '+' + digits
  return digits.length === 10 ? '+52' + digits : '+' + digits // a Mexican 10-digit number
}

/** One short line for the back office: "google / cpc · campaña" or the landing page. */
export function sourceLine(src) {
  if (!src || typeof src !== 'object') return ''
  const parts = []
  if (src.utm_source || src.utm_medium) parts.push([src.utm_source, src.utm_medium].filter(Boolean).join(' / '))
  if (src.utm_campaign) parts.push(src.utm_campaign)
  if (src.gclid && !src.utm_source) parts.push('Google Ads')
  if (!parts.length && src.referrer) { try { parts.push(new URL(src.referrer).hostname.replace(/^www\./, '')) } catch { /* not a URL */ } }
  if (!parts.length) parts.push('directo')
  if (src.landing_page) parts.push(src.landing_page)
  return parts.join(' · ')
}
