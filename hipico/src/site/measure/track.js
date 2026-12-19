/**
 * STEP-96, the browser side (port of Eco Tours' consent-runtime.ts): Consent Mode, the tags once the visitor says
 * yes, page views on every route change, and the club's leads. Without an ID a tag never loads; without a yes
 * nothing is sent. Public site only: the family app and the back office never start this.
 */
import { ATTRIBUTION_KEY, CONSENT_KEY, TAG_IDS, consentState, firstTouch, makeChoice, normaliseEmail, normalisePhone, readChoice, tagsToLoad } from './consent.js'

const safe = (f, fallback) => { try { return f() } catch { return fallback } }
const listeners = new Set()
let started = false
let choice = null
const loaded = { gtag: false, ga4: false, ads: false, clarity: false }
const pending = [] // events before the visitor answered; sent if they say yes on this page
let ids = TAG_IDS

const store = (k) => safe(() => window[k], null)
// gtag.js reads `arguments` objects from dataLayer, so pushes use `arguments`, not an array.
function g() { window.dataLayer = window.dataLayer || []; window.dataLayer.push(arguments) } // eslint-disable-line prefer-rest-params

function addScript(src) {
  const s = document.createElement('script')
  s.async = true
  s.src = src
  document.head.appendChild(s)
}

function load() {
  const may = tagsToLoad(choice, ids)
  if ((may.ga4 || may.ads) && !loaded.gtag) {
    addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(may.ga4 ? ids.ga4 : ids.gads)}`)
    g('js', new Date())
    loaded.gtag = true
  }
  if (may.ga4 && !loaded.ga4) { g('config', ids.ga4, { send_page_view: false }); loaded.ga4 = true }
  if (may.ads && !loaded.ads) { g('config', ids.gads, { allow_enhanced_conversions: true }); loaded.ads = true }
  if (may.clarity && !loaded.clarity) {
    window.clarity = window.clarity || function clarity() { (window.clarity.q = window.clarity.q || []).push(arguments) } // eslint-disable-line prefer-rest-params
    addScript(`https://www.clarity.ms/tag/${encodeURIComponent(ids.clarity)}`)
    window.clarity('consent')
    loaded.clarity = true
  }
}

const emit = () => listeners.forEach((f) => f())

/** Starts once, on the first public page. `testIds` only for tests. */
export function startMeasure(testIds) {
  if (started || typeof window === 'undefined') return
  started = true
  if (testIds) ids = testIds
  g('consent', 'default', { ...consentState(null), wait_for_update: 500 })
  choice = readChoice(safe(() => store('localStorage')?.getItem(CONSENT_KEY), null))
  safe(() => {
    const ss = store('sessionStorage')
    const prev = ss?.getItem(ATTRIBUTION_KEY)
    ss?.setItem(ATTRIBUTION_KEY, JSON.stringify(firstTouch(prev ? JSON.parse(prev) : null, new URL(window.location.href), document.referrer)))
  })
  if (choice) { g('consent', 'update', consentState(choice)); load() }
  // Every WhatsApp button on the site is a lead (trial class, service sheets, footer).
  document.addEventListener('click', (e) => {
    const a = e.target?.closest?.('a[href*="wa.me"], a[href*="api.whatsapp.com"]')
    if (a && !a.closest('.cform')) lead('whatsapp', { location: a.closest('[aria-labelledby], section, footer')?.id || '' })
  }, true)
  emit()
}

export const consentChoice = () => choice
export const needsAnswer = () => started && !choice
export function onConsentChange(f) { listeners.add(f); return () => listeners.delete(f) }

export function choose(measurement, ads) {
  const previous = choice
  choice = makeChoice(measurement, ads)
  safe(() => store('localStorage')?.setItem(CONSENT_KEY, JSON.stringify(choice)))
  g('consent', 'update', consentState(choice))
  if (ids.ga4) window['ga-disable-' + ids.ga4] = !measurement
  if (loaded.clarity && previous?.measurement !== measurement) {
    if (measurement) {
      window.clarity('start')
      window.clarity('consent')
    } else {
      window.clarity('consent', false)
      window.clarity('stop')
    }
  }
  load()
  if (measurement) while (pending.length) send(...pending.shift())
  pending.length = 0
  reopen = false
  emit()
}

let reopen = false
/** "Cookies" in the footer: the banner again, with the two choices open. */
export function openCookies() { reopen = true; emit() }
export function closeCookies() { reopen = false; emit() }
export const isReopened = () => reopen

function send(name, params) {
  if (loaded.ga4 && choice?.measurement) g('event', name, { ...params, send_to: ids.ga4 })
}

/** A GA4 event; kept until the visitor answers, dropped if they say no. */
export function track(name, params) {
  if (!started) return
  if (loaded.ga4) send(name, params)
  else if (!choice) pending.push([name, params])
}

export function pageView(lang) {
  track('page_view', { page_location: window.location.href, page_path: window.location.pathname, page_title: document.title, language: lang })
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * A lead: contact form sent, WhatsApp tapped, enrolment or shop order sent. GA4 `generate_lead`; Google Ads
 * conversion (with the hashed email/phone for enhanced conversions) only with the Publicidad yes.
 */
export async function lead(kind, { email, phone, value, currency = 'MXN', id, ...rest } = {}) {
  if (!started) return
  const params = { lead_type: kind, ...rest, ...(value ? { value, currency } : {}) }
  track('generate_lead', params)
  const may = tagsToLoad(choice, ids)
  if (!may.ads || !ids.gadsLabel) return
  const permission = choice
  const data = {}
  const e = normaliseEmail(email)
  const p = normalisePhone(phone)
  if (e) data.sha256_email_address = await sha256(e).catch(() => '')
  if (p) data.sha256_phone_number = await sha256(p).catch(() => '')
  if (permission !== choice) return
  if (data.sha256_email_address || data.sha256_phone_number) g('set', 'user_data', data)
  g('event', 'conversion', { send_to: `${ids.gads}/${ids.gadsLabel}`, ...(value ? { value, currency } : {}), ...(id ? { transaction_id: String(id) } : {}) })
}

/** The visit's first touch, sent with contact messages and enrolments. */
export const attribution = () => safe(() => JSON.parse(store('sessionStorage')?.getItem(ATTRIBUTION_KEY) || 'null'), null)

export { loaded as _loaded }
