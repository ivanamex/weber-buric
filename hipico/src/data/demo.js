// Demo mode: sample data kept in this browser (localStorage). Same rules as the live database.
import { createSeed, DEMO_FAMILY_ID } from './seed.js'
import { planPrice, BOARDING_MONTHLY, CAMP, CLASS_PRICES, CLASS_KINDS, SITE_PRICES, applyPrices, resetPrices } from './prices.js'
import { monthKeyOf, currentMonthKey, nextMonthKey, hoursUntil, todayKey, periodOf, addDays, daysBetween, weekdayOf } from '../lib/time.js'
import { shopProductsSeed, shopOrdersSeed, photosOf, bgOf } from './shopSeed.js'
import { stockNum, unitPrice, listPrice, ORDER_MAX, frePrice, FRE_DEFAULTS, sizeKey, photoBg, matchesWords } from './shop.js'
import { freCatalogSeed, wishlistsSeed } from './freSeed.js'
import { consentDocs, missingConsents, consentsRequired, docText, sha256Hex, allConsentRows } from './consents.js'
import { canRent, byId, isActiveBooking, getPlan, planRemaining, canCancel, boardingStatus, LEVELS, planStart, planEnd, planRenewal, HORSE_STATUSES, nextPayAfter, HEALTH_KINDS, slotRuns, isClosed, isOneOff, pickHorse, horseBusy, riderBusy, slotMinutes, closedWeekdays, horseStatus, activePack } from './queries.js'

// The demo keeps its data under its own names, apart from the real app. The chosen role is never saved:
// every visit to /demo starts on the role picker.
const KEY = 'hipico.demo.state'
const OLD_KEY = 'hipico.state.v1' // before the demo had its own names

function load() {
  try {
    localStorage.removeItem(OLD_KEY)
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      // Any saved demo state comes back (activate() brings older ones up to date); a broken one starts again.
      if (s && typeof s === 'object' && Array.isArray(s.families)) return { ...s, session: null }
    }
  } catch { /* corrupted or unavailable storage → reseed */ }
  return null
}
function persist(s) {
  if (memoryOnly) return s
  try { localStorage.setItem(KEY, JSON.stringify({ ...s, session: null })) } catch { /* private mode: keep in memory */ }
  return s
}

let state = null
let memoryOnly = false // the landing's phone preview: fresh sample data, nothing saved in the browser
let publish = () => {}
// The demo cannot fetch photos restricted to signed-in club members.
const view = () => ({
  ...state, mode: memoryOnly ? 'preview' : 'demo', status: 'ready', loadedAt: Date.now(),
  horses: state.horses.map((h) => h.photosPublic?.includes(false)
    ? { ...h, photos: h.photos.filter((_, i) => h.photosPublic[i] !== false), photosPublic: h.photosPublic.filter(Boolean) }
    : h),
})

function commit(next) {
  state = persist(next)
  publish(view())
}
/** Run an action against a draft copy; commit only when it succeeds. */
function mutate(fn) {
  const draft = structuredClone(state)
  const result = fn(draft) || { ok: true }
  if (result.ok) commit(draft)
  return result
}
const fail = (code, extra) => ({ ok: false, code, ...extra })
const nextId = (s, prefix) => `${prefix}${s.nextId++}`
const now = () => new Date().toISOString()

let storageListener = false
export function activate(setState, inMemory = false) {
  publish = setState
  if (inMemory !== memoryOnly) { state = null; memoryOnly = inMemory }
  state ||= memoryOnly ? { ...createSeed(), session: { role: 'family', familyId: DEMO_FAMILY_ID } } : load() || persist(createSeed())
  // Demo states saved before the owner's panel: add its sample data once.
  if (!state.employees && !memoryOnly) {
    const seed = createSeed()
    for (const k of ['employees', 'salaryPayments', 'expenseCategories', 'expenses', 'horseSales']) state[k] = seed[k]
    state.settings = { ...seed.settings, ...state.settings, modulePayroll: true, moduleProfit: true, moduleSales: true }
    persist(state)
  }
  // Demo states saved before the horse profile: add the sample care, health and horse details once.
  if (!state.horseCare && !memoryOnly) {
    const seed = createSeed()
    state.horseCare = seed.horseCare
    state.horseHealth = seed.horseHealth
    for (const h of state.horses) Object.assign(h, { ...Object.fromEntries(Object.entries(byId(seed.horses, h.id) || {}).filter(([k]) => h[k] == null)) })
    persist(state)
  }
  // Demo states saved before closed days and bulk classes: start again from the sample data (the club now closes on Mondays).
  if (!state.settings?.closedWeekdays && !memoryOnly) state = persist(createSeed())
  // Demo states from before the sample data was corrected (dates, horses by level, bank details) or before the real class
  // and plan prices: start again once.
  if ((state.version || 1) < 6 && !memoryOnly) state = persist({ ...createSeed(), session: state.session })
  // Demo states saved before the shop: add its products and the two sample orders once (nothing else changes).
  if ((state.version || 1) < 7 && !memoryOnly) {
    const shop = shopOrdersSeed(state.families, (d) => new Date(Date.now() + d * 86400000).toISOString())
    state = persist({ ...state, version: 7, shopProducts: shopProductsSeed(), shopOrders: shop.orders, payments: [...state.payments, ...shop.payments], settings: { ...state.settings, moduleShop: true } })
  }
  // Demo states saved before the products' photos: add them where a product has none (uploads stay).
  if ((state.version || 1) < 8 && !memoryOnly) {
    state = persist({ ...state, version: 8, shopProducts: (state.shopProducts || []).map((p) => (p.photos?.length ? p : { ...p, photos: photosOf(p.slug) })) })
  }
  if (state.version < 10 && !memoryOnly) {
    const seed = createSeed()
    const merge = (rows, samples) => [
      ...samples.map((sample) => ({ ...sample, ...byId(rows, sample.id), name: sample.name })),
      ...rows.filter((r) => !byId(samples, r.id)),
    ]
    state = persist({ ...state, version: 10, horses: merge(state.horses, seed.horses), instructors: merge(state.instructors, seed.instructors) })
  }
  // Demo states saved before the coat drawings: the sample horses take their real photos and coats (or none), uploads stay.
  if (state.version < 11 && !memoryOnly) {
    const seed = createSeed()
    state = persist({ ...state, version: 11, horses: state.horses.map((h) => {
      const s = byId(seed.horses, h.id)
      return s ? { ...h, coat: s.coat, photos: [...s.photos, ...(h.photos || []).filter((p) => !p.startsWith('/img/club/') && !p.startsWith('/img/gallery/') && !s.photos.includes(p))] } : h
    }) })
  }
  // Demo states saved before the real team: the club's own people replace the invented ones (classes and payroll follow).
  if (state.version < 12 && !memoryOnly) {
    const seed = createSeed()
    const ids = new Set(seed.instructors.map((i) => i.id))
    const added = state.instructors.filter((i) => !ids.has(i.id) && !['i3', 'i5'].includes(i.id) && !/^i\d$/.test(i.id))
    state = persist({ ...state, version: 12, instructors: [...seed.instructors, ...added],
      slots: state.slots.map((sl) => ({ ...sl, instructorId: sl.instructorId === 'i3' ? 'i1' : sl.instructorId === 'i5' ? 'i4' : sl.instructorId })),
      employees: seed.employees, salaryPayments: seed.salaryPayments })
  }
  // Demo states saved before Nati, and with Mara's surname: the seed's team again (people added in the demo stay).
  if (state.version < 13 && !memoryOnly) {
    const seed = createSeed()
    const ids = new Set(seed.instructors.map((i) => i.id))
    state = persist({ ...state, version: 13, instructors: [...seed.instructors, ...state.instructors.filter((i) => !ids.has(i.id))] })
  }
  // Demo states saved with invented prices (STEP-83N): drop the example pensión, hourly-ride and party payments and the ride.
  if (state.version < 14 && !memoryOnly) {
    const out = (p) => (p.service === 'boarding' && !BOARDING_MONTHLY) || p.service === 'rental' || (p.service === 'events' && p.meta?.kind === 'birthday')
    state = persist({ ...state, version: 14, payments: state.payments.filter((p) => !out(p)), rentals: [] })
  }
  // STEP-102: the demo's horses are now the stables' real ones (nothing invented): start again from the sample data.
  if (state.version < 15 && !memoryOnly) state = persist({ ...createSeed(), version: 15 })
  // STEP-110: renamed horses (Equinox, Biggy, Edward) and new real photos; keep any photo already added in the demo.
  if (state.version < 16 && !memoryOnly) {
    const fresh = new Map(createSeed().horses.map((h) => [h.id, h]))
    state = persist({ ...state, version: 16, horses: state.horses.map((h) => {
      const f = fresh.get(h.id)
      if (!f) return h
      const rename = { Eek: 'Equinox', Diggy: 'Biggy', Eduard: 'Edward' }[h.name]
      return { ...h, name: rename || h.name, ...((h.photos || []).length ? {} : { photos: f.photos, photosPublic: f.photosPublic }) }
    }) })
  }
  // STEP-116: Emi's new profile photo (only where the old one is still set).
  if (state.version < 17 && !memoryOnly) {
    state = persist({ ...state, version: 17, instructors: (state.instructors || []).map((i) => (i.photo === '/img/team/club/emi.webp' ? { ...i, photo: '/img/team/club/emi-2.webp' } : i)) })
  }
  // Demo states saved before FreeRide's catalog: add the sample piece of it once.
  if (!state.freCatalog && !memoryOnly) {
    state = persist({ ...state, freCatalog: freCatalogSeed(), settings: { freMxnFactor: FRE_DEFAULTS.factor, freDiscount: FRE_DEFAULTS.discount, freHiddenTypes: [], freLastSync: now(), freLastCount: 19, ...state.settings } })
  }
  // Demo states saved before the wish lists: add the sample list once (and the catalog sample with its horse piece).
  if (!state.shopWishlists && !memoryOnly) state = persist({ ...state, shopWishlists: wishlistsSeed(), freCatalog: freCatalogSeed() })
  // Demo states saved before "Para quién": the catalog sample again, now with who each piece is for.
  if (!memoryOnly && (state.freCatalog || []).some((r) => !r.audience)) state = persist({ ...state, freCatalog: freCatalogSeed() })
  // …and before FreeRide's other options (grip, length, sleeve): the sample again, with a breech and a shirt that have them.
  if (!memoryOnly && (state.freCatalog || []).some((r) => !r.extras || !r.imagesBg || r.imagesBg.includes('white'))) state = persist({ ...state, freCatalog: freCatalogSeed() })
  // …and before photos on white: each sample photo's background.
  if (!memoryOnly && (state.shopProducts || []).some((p) => !p.photosBg || p.photosBg.some((b) => b === 'white' || b === 'photo'))) state = persist({ ...state, shopProducts: state.shopProducts.map((p) => ({ ...p, photosBg: (p.photosBg || bgOf(p.photos)).map((b, i) => (b === 'white' || b === 'photo' ? bgOf(p.photos)[i] || photoBg(b) : b)) })) })
  // Demo states saved before the website's contact form: add the sample messages once.
  if (!state.contactMessages && !memoryOnly) { state.contactMessages = createSeed().contactMessages; persist(state) }
  if (state.classPrices) applyPrices(Object.fromEntries(CLASS_KINDS.map((k) => [`class_${k}`, state.classPrices[k]])))
  if (!memoryOnly && !storageListener && typeof window !== 'undefined') {
    storageListener = true
    // Keep tabs in sync when the demo is open twice.
    window.addEventListener('storage', (e) => {
      if (e.key === KEY && !memoryOnly) { const s = load(); if (s) { state = { ...s, session: state.session }; publish(view()) } }
    })
  }
  publish(view())
}

function login(role) {
  return mutate((s) => {
    const family = byId(s.families, DEMO_FAMILY_ID)
    if (role === 'family' && (family?.active === false || family?.deletedAt)) return fail(family.deletedAt ? 'accountDeleted' : 'accountBlocked')
    s.session = { role, familyId: role === 'family' ? DEMO_FAMILY_ID : null }
  })
}
function logout() {
  return mutate((s) => { s.session = null })
}
function setPassword(password) {
  if (!password || password.length < 8) return fail('shortPassword')
  return mutate((s) => { s.hasPassword = true })
}
const liveOnly = () => ({ ok: true })

/** Back to the sample data. `{ wipe: true }` (from /demo?reset=1) also leaves the role, back to the picker. */
function resetDemo({ wipe = false } = {}) {
  resetPrices()
  receiptFiles.clear()
  try { localStorage.removeItem(FILES_KEY) } catch { /* ignore */ }
  const session = wipe ? null : state.session
  commit({ ...createSeed(), session })
  return { ok: true }
}

/**
 * Book a class. Rules: slot exists that weekday, class in the future, open spot,
 * rider level matches, rider not already in it, plan for that month with classes left.
 * Decrements the plan.
 */
function bookClass({ riderId, slotId, date }) {
  return mutate((s) => {
    const rider = byId(s.riders, riderId)
    const slot = byId(s.slots, slotId)
    if (!rider || rider.active === false || !slot || slot.active === false || !slotRuns(slot, date)) return fail('notFound')
    if (s.session?.role === 'family' && consentsRequired(s) && missingConsents(s, riderId).length) return fail('consentsMissing')
    if (hoursUntil(date, slot.time) <= 0) return fail('past')
    if (isClosed(s, date)) return fail('closed')
    if ((s.cancellations || []).some((c) => c.slotId === slotId && c.date === date)) return fail('classCancelled')
    const active = s.bookings.filter((b) => b.slotId === slotId && b.date === date && isActiveBooking(b))
    if (active.some((b) => b.riderId === riderId)) return fail('already')
    if (riderBusy(s, riderId, date, slot.time, slotMinutes(slot), slotId)) return fail('overlap')
    if (active.length >= slot.capacity) return fail('full')
    if (rider.level !== slot.level) return fail('level')
    const month = monthKeyOf(date)
    let plan = getPlan(s, riderId, date)
    // A standing plan renews on its own date: the new period is created (unpaid) on the first booking in it.
    if (!plan && rider.planClasses && (!rider.planStart || rider.planStart <= date) && planPrice(rider.planClasses)) {
      plan = openPeriod(s, rider, date)
    }
    if (!plan) return fail('noPlan', { month })
    if (plan.used >= plan.total) return fail('planEmpty', { month })

    const horseId = pickHorse(s, rider, slot, date)
    if (!horseId) return fail('noHorse')

    plan.used += 1
    const booking = { id: nextId(s, 'b'), slotId, date, riderId, horseId, status: 'booked', createdAt: now() }
    s.bookings.push(booking)
    return { ok: true, booking, remaining: planRemaining(plan) }
  })
}

/** Create the period of a standing plan that covers `date` (unpaid, with its pending payment). */
function openPeriod(s, rider, date) {
  const { startsOn, endsOn } = periodOf(rider.planStart || `${monthKeyOf(date)}-01`, date)
  const month = monthKeyOf(startsOn)
  if (s.plans.some((p) => p.riderId === rider.id && p.month === month)) return null
  const plan = { id: nextId(s, 'pl'), riderId: rider.id, month, startsOn, endsOn, total: rider.planClasses, used: 0, paid: false }
  s.plans.push(plan)
  s.payments.push({
    id: nextId(s, 'pay'), familyId: rider.familyId, service: 'plan', amount: planPrice(rider.planClasses),
    status: 'pending', method: null, createdAt: now(), paidAt: null, meta: { riderId: rider.id, month, start: startsOn, classes: rider.planClasses },
  })
  return plan
}

/** Same rules as book_single_class(): trial (one per rider, no plan), single (no plan), extra (plan that month). */
function bookSingleClass({ riderId, slotId, date, kind }) {
  return mutate((s) => {
    const rider = byId(s.riders, riderId)
    const slot = byId(s.slots, slotId)
    if (!(CLASS_KINDS.includes(kind) || kind === 'pack') || !rider || rider.active === false || !slot || slot.active === false || !slotRuns(slot, date)) return fail('notFound')
    if (s.session?.role === 'family' && consentsRequired(s) && missingConsents(s, riderId).length) return fail('consentsMissing')
    if (hoursUntil(date, slot.time) <= 0) return fail('past')
    if (isClosed(s, date)) return fail('closed')
    if ((s.cancellations || []).some((c) => c.slotId === slotId && c.date === date)) return fail('classCancelled')
    const hasPlan = Boolean(getPlan(s, riderId, date))
    if (kind === 'extra' && !hasPlan) return fail('noPlan')
    if (['trial', 'single'].includes(kind) && hasPlan) return fail('hasPlan')
    const pack = kind === 'pack' ? activePack(s, rider.familyId, date) : null
    if (kind === 'pack' && !pack) return fail('noPack')
    if (kind === 'trial' && s.bookings.some((b) => b.riderId === riderId && b.kind === 'trial' && isActiveBooking(b))) return fail('trialUsed')
    const active = s.bookings.filter((b) => b.slotId === slotId && b.date === date && isActiveBooking(b))
    if (active.some((b) => b.riderId === riderId)) return fail('already')
    if (riderBusy(s, riderId, date, slot.time, slotMinutes(slot), slotId)) return fail('overlap')
    if (active.length >= slot.capacity) return fail('full')
    if (rider.level !== slot.level) return fail('level')
    const horseId = pickHorse(s, rider, slot, date)
    if (!horseId) return fail('noHorse')
    const booking = { id: nextId(s, 'b'), slotId, date, riderId, horseId, status: 'booked', kind, createdAt: now() }
    if (pack) {
      booking.packId = pack.id
      pack.used += 1
      s.bookings.push(booking)
      return { ok: true, booking, packId: pack.id, left: pack.classes - pack.used }
    }
    // A class of this kind paid (or charged) on the website and not yet used: this booking takes it.
    let payment = s.payments.filter((p) => p.familyId === rider.familyId && p.service === 'class' && p.meta?.web && p.meta?.kind === kind && p.meta?.riderId === riderId && !p.meta?.bookingId)
      .sort((a, b) => (b.status === 'paid') - (a.status === 'paid') || a.createdAt.localeCompare(b.createdAt))[0]
    if (payment) payment.meta = { ...payment.meta, date, slotId, bookingId: booking.id }
    else {
      payment = {
        id: nextId(s, 'pay'), familyId: rider.familyId, service: 'class', amount: CLASS_PRICES[kind],
        status: 'pending', method: null, createdAt: now(), paidAt: null, meta: { riderId, kind, date, slotId, bookingId: booking.id },
      }
      s.payments.push(payment)
    }
    booking.paymentId = payment.id
    s.bookings.push(booking)
    return { ok: true, booking, payment, amount: payment.amount }
  })
}

/** A plan class returns to the plan; a class paid on its own drops its unpaid charge. */
function releaseBooking(s, b) {
  if ((b.kind || 'plan') === 'plan') {
    const plan = getPlan(s, b.riderId, b.date)
    if (plan) plan.used = Math.max(plan.used - 1, 0)
  } else if (b.kind === 'pack') {
    const pack = byId(s.classPacks || [], b.packId)
    if (pack) pack.used = Math.max(pack.used - 1, 0)
  } else if (b.paymentId) {
    s.payments = s.payments.filter((p) => !(p.id === b.paymentId && p.status === 'pending' && p.receiptStatus !== 'review'))
  }
}

/** Management: a package sold at the club, as a pending charge; marking it paid creates the package. */
function addPack({ familyId, classes }) {
  const price = SITE_PRICES[`pack_${classes}`]
  if (!price) return fail('badPlan')
  return mutate((s) => {
    const payment = { id: nextId(s, 'pay'), familyId, service: 'pack', amount: price, status: 'pending', method: null, createdAt: now(), paidAt: null, meta: { kind: 'pack', classes } }
    s.payments.push(payment)
    return { ok: true, payment_id: payment.id, amount: price }
  })
}

function saveClassPrices(prices) {
  const clean = {}
  for (const k of CLASS_KINDS) {
    const n = Number(prices[k])
    if (!Number.isFinite(n) || n < 0) return fail('missing')
    clean[k] = Math.round(n)
  }
  const res = mutate((s) => { s.classPrices = clean })
  applyPrices(Object.fromEntries(CLASS_KINDS.map((k) => [`class_${k}`, clean[k]])))
  return res
}

/** Cancel ≥12 h before start → class returns to the plan. */
function cancelBooking(bookingId) {
  return mutate((s) => {
    const b = byId(s.bookings, bookingId)
    if (!b) return fail('notFound')
    const slot = byId(s.slots, b.slotId)
    if (!canCancel(b, slot)) return fail('tooLate')
    b.status = 'cancelled'
    b.cancelledAt = now()
    releaseBooking(s, b)
    return { ok: true }
  })
}

/** Admin attendance. Both "attended" and "noshow" keep the class counted as used. */
function markAttendance(bookingId, status) {
  return mutate((s) => {
    const b = byId(s.bookings, bookingId)
    if (!b || b.status === 'cancelled') return fail('notFound')
    b.status = b.status === status ? 'booked' : status
    return { ok: true, status: b.status }
  })
}

/** Choose a plan: with none running today it starts today and renews on that day each month. Payment pending. */
function choosePlan({ riderId, classes }) {
  return mutate((s) => {
    const rider = byId(s.riders, riderId)
    if (!rider || !planPrice(classes)) return fail('notFound')
    const today = todayKey()
    let plan = getPlan(s, riderId, today)
    let from = null
    if (plan) {
      if (s.payments.some((p) => p.service === 'plan' && p.status === 'pending' && p.meta?.riderId === riderId && p.meta?.month === plan.month)) return fail('pendingExists')
      if (plan.total === classes) return fail('samePlan')
      if (classes < plan.used) return fail('belowUsed')
      from = plan.total
      plan.total = classes
      plan.paid = false
    } else {
      rider.planStart = today
      const { startsOn, endsOn } = periodOf(today, today)
      s.plans = s.plans.filter((p) => !(p.riderId === riderId && p.month === monthKeyOf(startsOn) && !p.used && !p.paid))
      plan = { id: nextId(s, 'pl'), riderId, month: monthKeyOf(startsOn), startsOn, endsOn, total: classes, used: 0, paid: false }
      s.plans.push(plan)
    }
    const payment = {
      id: nextId(s, 'pay'), familyId: rider.familyId, service: 'plan', amount: planPrice(classes),
      status: 'pending', method: null, createdAt: now(), paidAt: null, meta: { riderId, month: plan.month, start: planStart(plan), classes },
    }
    s.payments.push(payment)
    rider.planClasses = classes
    rider.planStart ||= planStart(plan)
    logChange(s, rider, { from, to: classes, kind: 'new', month: plan.month, on: planStart(plan), paymentId: payment.id })
    return { ok: true, payment }
  })
}

function logChange(s, rider, { from, to, kind, month, on = null, paymentId = null }) {
  s.planChanges ||= []
  s.planChanges.unshift({ id: nextId(s, 'pc'), riderId: rider.id, familyId: rider.familyId, fromClasses: from ?? null, toClasses: to, kind, effectiveMonth: month, effectiveOn: on, paymentId, createdAt: now() })
}

/** Same rules as change_plan() in the database: upgrade now (pay the difference), downgrade from the next renewal. */
function changePlan({ riderId, classes }) {
  return mutate((s) => {
    const rider = byId(s.riders, riderId)
    if (!rider || rider.active === false) return fail('notFound')
    if (!planPrice(classes)) return fail('badPlan')
    const today = todayKey()
    const plan = getPlan(s, riderId, today)
    if (!plan) return fail('noPlan')
    const month = plan.month
    if (classes === plan.total && (rider.planClasses ?? plan.total) === classes) return fail('samePlan')
    const planPayments = (m) => s.payments.filter((p) => p.service === 'plan' && p.status === 'pending' && p.meta?.riderId === riderId && p.meta?.month === m)
    const before = plan.total
    if (classes > plan.total) {
      if (planPayments(month).some((p) => p.meta?.kind === 'upgrade')) return fail('pendingExists')
      let payment
      if (!plan.paid) {
        payment = planPayments(month)[0]
        if (payment?.receiptStatus === 'review') return fail('pendingExists')
        plan.total = classes
        if (payment) Object.assign(payment, { amount: planPrice(classes), meta: { ...payment.meta, classes } })
      } else {
        payment = {
          id: nextId(s, 'pay'), familyId: rider.familyId, service: 'plan', amount: Math.max(planPrice(classes) - planPrice(plan.total), 0),
          status: 'pending', method: null, createdAt: now(), paidAt: null, meta: { riderId, month, start: planStart(plan), classes, fromClasses: plan.total, kind: 'upgrade' },
        }
      }
      if (!payment) {
        payment = { id: nextId(s, 'pay'), familyId: rider.familyId, service: 'plan', amount: planPrice(classes), status: 'pending', method: null, createdAt: now(), paidAt: null, meta: { riderId, month, start: planStart(plan), classes } }
      }
      if (!s.payments.includes(payment)) s.payments.push(payment)
      logChange(s, rider, { from: before, to: classes, kind: 'upgrade', month, on: today, paymentId: payment.id })
      rider.planClasses = classes
      rider.planStart ||= planStart(plan)
      return { ok: true, kind: 'upgrade', payment, effective: today }
    }
    // Downgrade: from the next renewal date, never while an upgrade is still unpaid.
    if (planPayments(month).some((p) => p.meta?.kind === 'upgrade')) return fail('pendingExists')
    const effective = planRenewal(plan)
    rider.planClasses = classes
    rider.planStart ||= planStart(plan)
    const nextPlan = getPlan(s, riderId, effective)
    if (nextPlan && !nextPlan.paid && nextPlan.used <= classes) {
      nextPlan.total = classes
      for (const p of planPayments(nextPlan.month)) if (p.receiptStatus !== 'review') Object.assign(p, { amount: planPrice(classes), meta: { ...p.meta, classes } })
    }
    logChange(s, rider, { from: before, to: classes, kind: 'downgrade', month: monthKeyOf(effective), on: effective })
    return { ok: true, kind: 'downgrade', effective }
  })
}

/** A regular plan payment marks the month paid; an upgrade difference adds the classes. */
function applyPlanPayment(s, p) {
  if (p.service === 'shop') {
    const o = p.meta?.kind === 'shop' && byId(s.shopOrders || [], p.meta.order)
    if (o && ['nuevo', 'apartado'].includes(o.status)) o.status = 'pagado'
    return
  }
  if (p.service === 'pack') {
    // A paid package: the family's classes, valid 6 months from the payment (once per charge).
    s.classPacks = s.classPacks || []
    if (!s.classPacks.some((k) => k.paymentId === p.id) && p.meta?.classes) {
      const start = todayKey()
      const end = new Date(`${start}T12:00:00`); end.setMonth(end.getMonth() + 6)
      s.classPacks.push({ id: nextId(s, 'pk'), familyId: p.familyId, classes: p.meta.classes, used: 0, startsOn: start, expiresOn: end.toISOString().slice(0, 10), paymentId: p.id })
    }
    return
  }
  if (p.service !== 'plan') return
  const plan = getPlan(s, p.meta.riderId, p.meta.month)
  if (!plan) return
  if (p.meta.kind === 'upgrade') plan.total = Math.max(plan.total, p.meta.classes)
  else plan.paid = true
}

function requestBoardingPayment(familyId, month = currentMonthKey()) {
  return mutate((s) => {
    const horses = s.horses.filter((h) => h.type === 'boarded' && h.ownerFamilyId === familyId)
    if (!horses.length) return fail('noHorse')
    let created = 0
    for (const horse of horses) {
      const existing = s.payments.find((p) => p.service === 'boarding' && p.meta?.horseId === horse.id && p.meta?.month === month)
      if (existing) continue
      s.payments.push({
        id: nextId(s, 'pay'), familyId, service: 'boarding', amount: BOARDING_MONTHLY, status: 'pending',
        method: null, createdAt: now(), paidAt: null, meta: { horseId: horse.id, month },
      })
      created++
    }
    if (!created) {
      const allPaid = boardingStatus(s, familyId, month).every((b) => b.status === 'paid')
      return fail(allPaid ? 'alreadyPaid' : 'pendingExists')
    }
    return { ok: true }
  })
}

/** Admin marks a payment as collected (cash / transfer) and applies side effects. */
function markPaid(paymentId, method) {
  return mutate((s) => {
    const p = byId(s.payments, paymentId)
    if (!p || p.status !== 'pending') return fail('notFound')
    p.status = 'paid'
    p.method = method
    p.paidAt = now()
    if (p.receiptStatus) { p.receiptStatus = 'approved'; p.reviewedAt = now() }
    applyPlanPayment(s, p)
    return { ok: true, payment: p }
  })
}

function registerCamp({ eventId, riderId }) {
  return mutate((s) => {
    const ev = byId(s.events, eventId)
    const rider = byId(s.riders, riderId)
    if (!ev || !rider) return fail('notFound')
    const regs = s.campRegistrations.filter((r) => r.eventId === eventId)
    if (regs.some((r) => r.riderId === riderId)) return fail('already')
    if (regs.length >= ev.capacity) return fail('full')
    const payment = {
      id: nextId(s, 'pay'), familyId: rider.familyId, service: 'camp', amount: ev.deposit ?? CAMP.deposit,
      status: 'pending', method: null, createdAt: now(), paidAt: null, meta: { riderId, eventId },
    }
    s.payments.push(payment)
    s.campRegistrations.push({ id: nextId(s, 'cr'), eventId, riderId, paymentId: payment.id, createdAt: now() })
    return { ok: true, payment }
  })
}

/** Horse rental (trail ride). Horse must be free at that date/time; pay at the club. */
async function availableRentals({ date, time, hours }) {
  return state.horses.filter((h) => canRent(h, state.settings) && !horseBusy(state, h.id, date, time, hours * 60)).map((h) => h.id)
}
function assignClassHorse(booking, horseId) {
  return mutate((s) => {
    const b = byId(s.bookings, booking)
    const h = byId(s.horses, horseId)
    if (s.session?.role !== 'admin' || b?.status !== 'booked' || !h?.tags?.includes('escuela') || h.active === false) return fail('noHorse')
    const sl = byId(s.slots, b.slotId)
    if (b.horseId !== horseId && horseBusy(s, horseId, b.date, sl.time, sl.duration || 60)) return fail('horseBusy')
    b.horseId = horseId
  })
}
function bookRental({ familyId, date, time, hours, horseId }) {
  return mutate((s) => {
    if (!date || !time || !horseId) return fail('missing')
    const horse = byId(s.horses, horseId)
    if (!canRent(horse, s.settings) || ![1, 2, 3, 4].includes(hours)) return fail('notFound')
    if (hoursUntil(date, time) <= 0) return fail('past')
    if (horseBusy(s, horseId, date, time, hours * 60)) return fail('horseBusy')
    const rental = { id: nextId(s, 'rt'), familyId, date, time, hours, horseId, createdAt: now() }
    s.rentals.push(rental)
    s.payments.push({
      id: nextId(s, 'pay'), familyId, service: 'rental', amount: 0, // STEP-83N: no hourly rental any more status: 'pending',
      method: null, createdAt: now(), paidAt: null, meta: { rentalId: rental.id },
    })
    return { ok: true, rental }
  })
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const familyNameFor = (contact) => `Familia ${contact.trim().split(/\s+/).pop()}`

/** Same rules as the database: unique email, at least one rider, valid levels and plans. */
function createFamilyIn(s, p, preloaded = true) {
  const email = (p.email || '').trim().toLowerCase()
  const contact = (p.contact || '').trim()
  if (!EMAIL_RE.test(email) || !contact) return fail('missing')
  if (s.families.some((f) => f.email?.toLowerCase() === email)) return fail('emailExists')
  const riders = (p.riders || []).filter((r) => r.name?.trim())
  if (!riders.length) return fail('noRiders')
  if (riders.some((r) => !LEVELS.includes(r.level))) return fail('missing')
  const start = p.start || todayKey()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return fail('missing')
  const today = todayKey()
  const period = periodOf(start, start > today ? start : today)
  const month = monthKeyOf(period.startsOn)
  const plans = riders.map((r) => (preloaded ? Number(r.plan || p.plan) || null : null))
  if (plans.some((n) => n && !planPrice(n))) return fail('badPlan')
  const family = {
    id: nextId(s, 'f'), name: p.name?.trim() || familyNameFor(contact), contact, email,
    phone: p.phone?.trim() || '', active: true, selfSignup: !preloaded,
  }
  s.families.push(family)
  riders.forEach((r, i) => {
    const rider = {
      id: nextId(s, 'r'), familyId: family.id, name: r.name.trim(), age: Number(r.age) || null, level: r.level,
      active: true, planClasses: plans[i], planStart: plans[i] ? start : null,
    }
    s.riders.push(rider)
    if (plans[i]) s.plans.push({ id: nextId(s, 'pl'), riderId: rider.id, month, ...period, total: plans[i], used: 0, paid: true })
  })
  return { ok: true, family }
}

function createFamily(p) {
  return mutate((s) => createFamilyIn(s, p))
}

/** Same as admin_set_plan(): the period runs date to date from the start date. It updates the plan that period
 *  overlaps (never a second one) and only counts as paid when no charge for it is pending. */
function setPlanIn(s, riderId, classes, start) {
  const rider = byId(s.riders, riderId)
  if (!rider) return fail('notFound')
  if (classes && !planPrice(classes)) return fail('badPlan')
  if (!classes) {
    rider.planClasses = null
    rider.planStart = null
    return { ok: true }
  }
  const today = todayKey()
  const anchor = start || rider.planStart || today
  const { startsOn, endsOn } = periodOf(anchor, anchor > today ? anchor : today)
  const month = monthKeyOf(startsOn)
  const overlapping = s.plans.filter((p) => p.riderId === riderId && planStart(p) <= endsOn && planEnd(p) >= startsOn)
    .sort((a, b) => (planStart(b) <= today && planEnd(b) >= today) - (planStart(a) <= today && planEnd(a) >= today) || planStart(b).localeCompare(planStart(a)))
  const plan = overlapping[0] || null
  if (plan && classes < plan.used) return fail('belowUsed')
  const charges = (m) => s.payments.filter((p) => p.service === 'plan' && p.status === 'pending' && p.meta?.riderId === riderId && p.meta?.month === m && p.meta?.kind !== 'upgrade')
  const pending = [...charges(month), ...(plan ? charges(plan.month) : [])]
  rider.planClasses = classes
  rider.planStart = anchor
  // Other unused, unpaid periods inside the new one go away; an earlier one now ends the day before.
  s.plans = s.plans.filter((p) => p === plan || !(overlapping.includes(p) && !p.used && !p.paid))
  for (const p of s.plans) {
    if (p !== plan && overlapping.includes(p) && planStart(p) < startsOn) Object.assign(p, { startsOn: planStart(p), endsOn: addDays(startsOn, -1) })
  }
  const free = !s.plans.some((p) => p !== plan && p.riderId === riderId && p.month === month)
  if (plan) Object.assign(plan, { total: classes, paid: plan.paid || !pending.length, startsOn, endsOn, month: free ? month : plan.month })
  else s.plans.push({ id: nextId(s, 'pl'), riderId, month, startsOn, endsOn, total: classes, used: 0, paid: !pending.length })
  // A pending charge follows the new plan (not while its receipt is being reviewed).
  for (const p of pending) if (p.receiptStatus !== 'review') Object.assign(p, { amount: planPrice(classes), meta: { ...p.meta, classes, month: plan && !free ? plan.month : month, start: startsOn } })
  return { ok: true }
}

/** Save management edits: family fields, rider changes (new riders have no id) and plan changes. */
function saveFamily({ familyId, fields, riders = [] }) {
  return mutate((s) => {
    const family = byId(s.families, familyId)
    if (!family) return fail('notFound')
    const email = (fields.email ?? family.email).trim().toLowerCase()
    if (!EMAIL_RE.test(email) || !(fields.contact ?? family.contact).trim()) return fail('missing')
    if (s.families.some((f) => f.id !== familyId && f.email?.toLowerCase() === email)) return fail('emailExists')
    Object.assign(family, {
      name: (fields.name ?? family.name).trim() || family.name,
      contact: (fields.contact ?? family.contact).trim(),
      email,
      phone: (fields.phone ?? family.phone ?? '').trim(),
    })
    for (const r of riders) {
      if (!r.name?.trim() || !LEVELS.includes(r.level)) return fail('missing')
      let rider = r.id && byId(s.riders, r.id)
      if (!rider) {
        rider = { id: nextId(s, 'r'), familyId, name: r.name.trim(), age: Number(r.age) || null, level: r.level, active: true, planClasses: null, planStart: null }
        s.riders.push(rider)
      } else {
        Object.assign(rider, { name: r.name.trim(), level: r.level, age: Number(r.age) || null, active: r.active !== false })
      }
      // Only a plan or a start date that actually changed is assigned again.
      const classes = Number(r.planClasses) || null
      const planChanged = classes !== (rider.planClasses || null)
      const startChanged = Boolean(classes && r.planStart && r.planStart !== rider.planStart)
      if (planChanged || startChanged) {
        const res = setPlanIn(s, rider.id, classes, r.planStart || null)
        if (!res.ok) return res
      }
    }
    return { ok: true }
  })
}

function deleteFamily(familyId) {
  return mutate((s) => {
    const family = byId(s.families, familyId)
    if (!family) return fail('notFound')
    family.deletedAt = now()
    const riderIds = new Set(s.riders.filter((r) => r.familyId === familyId).map((r) => r.id))
    for (const b of s.bookings.filter((x) => riderIds.has(x.riderId) && x.status === 'booked' && x.date >= todayKey())) {
      const slot = byId(s.slots, b.slotId)
      if (slot && hoursUntil(b.date, slot.time) <= 0) continue
      Object.assign(b, { status: 'cancelled', cancelledAt: now() })
      releaseBooking(s, b)
    }
    return { ok: true }
  })
}

/** Block (paused: no sign-in, no bookings) or unblock. */
function setFamilyActive(familyId, active) {
  return mutate((s) => {
    const family = byId(s.families, familyId)
    if (!family) return fail('notFound')
    family.active = active
    family.deactivatedAt = active ? null : now()
    return { ok: true }
  })
}

/* ───────── Transfer receipts ───────── */
// The demo has no file storage: small receipts are kept in this browser, larger ones only for this visit.
const FILES_KEY = 'hipico.demo.receipts'
const receiptFiles = new Map(Object.entries((() => { try { return JSON.parse(localStorage.getItem(FILES_KEY)) || {} } catch { return {} } })()))
const keepFile = (id, file) => {
  receiptFiles.set(id, { url: URL.createObjectURL(file), type: file.type })
  if (file.size > 1.5 * 1024 * 1024) return
  const reader = new FileReader()
  reader.onload = () => {
    receiptFiles.set(id, { url: reader.result, type: file.type })
    try { localStorage.setItem(FILES_KEY, JSON.stringify(Object.fromEntries([...receiptFiles].filter(([, f]) => f.url.startsWith('data:'))))) } catch { /* full: keep for this visit */ }
  }
  reader.readAsDataURL(file)
}
const SAMPLE_RECEIPT = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="520" viewBox="0 0 360 520">
<rect width="360" height="520" rx="18" fill="#fff"/><rect width="360" height="84" rx="18" fill="#2E5339"/><rect y="60" width="360" height="24" fill="#2E5339"/>
<text x="24" y="50" font-family="Inter, sans-serif" font-size="20" font-weight="600" fill="#fff">Transferencia SPEI</text>
<g font-family="Inter, sans-serif" fill="#24211C"><text x="24" y="130" font-size="13" fill="#6E675C">Importe</text><text x="24" y="160" font-size="28" font-weight="700">$3,000.00 MXN</text>
<text x="24" y="210" font-size="13" fill="#6E675C">Concepto</text><text x="24" y="232" font-size="16">Anticipo campamento · Ximena</text>
<text x="24" y="280" font-size="13" fill="#6E675C">Beneficiario</text><text x="24" y="302" font-size="16">Hípico Riviera Maya</text>
<text x="24" y="350" font-size="13" fill="#6E675C">Estado</text><text x="24" y="372" font-size="16" fill="#7C9070" font-weight="600">Liquidada</text></g>
<text x="180" y="480" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#4E7A5A">Comprobante de ejemplo · demo</text></svg>`)}`

export const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif', 'application/pdf']
export const RECEIPT_MAX_BYTES = 10 * 1024 * 1024

function uploadReceipt(paymentId, file) {
  if (!file || file.size > RECEIPT_MAX_BYTES) return fail('fileTooBig')
  return mutate((s) => {
    const p = byId(s.payments, paymentId)
    if (!p || p.status !== 'pending' || p.familyId !== s.session?.familyId) return fail('notFound')
    keepFile(paymentId, file)
    Object.assign(p, { receiptPath: `demo/${paymentId}/${file.name}`, receiptStatus: 'review', receiptNote: null, receiptUploadedAt: now(), reviewedAt: null })
    return { ok: true }
  })
}

/** "En el club": the family says it will pay at the office; Cobros shows it and the reminders wait 3 days. */
function payAtClub(paymentId) {
  return mutate((s) => {
    const p = byId(s.payments, paymentId)
    if (!p || p.status !== 'pending' || p.familyId !== s.session?.familyId) return fail('notFound')
    p.meta = { ...(p.meta || {}), payAtClub: todayKey() }
    return { ok: true }
  })
}

/** "Ya pagué en el club": no receipt; the charge waits in Cobros → Por revisar ("Dice que pagó en el club") and the
 *  reminders stop until the club approves it (paid in cash) or rejects it with a note. */
function saidPaidAtClub(paymentId) {
  return mutate((s) => {
    const p = byId(s.payments, paymentId)
    if (!p || p.status !== 'pending' || p.familyId !== s.session?.familyId || p.receiptStatus === 'review') return fail('notFound')
    Object.assign(p, { receiptStatus: 'review', receiptPath: null, receiptNote: null, receiptUploadedAt: now(), reviewedAt: null, meta: { ...(p.meta || {}), saidPaidAtClub: todayKey() } })
    return { ok: true }
  })
}

/** The demo's card payment: no Mercado Pago here, so the charge is simply marked paid by card. */
function simulateCardPayment(paymentId) {
  return mutate((s) => {
    const p = byId(s.payments, paymentId)
    if (!p || p.status !== 'pending' || p.familyId !== s.session?.familyId) return fail('notFound')
    Object.assign(p, { status: 'paid', method: 'card', paidAt: now(), meta: { ...(p.meta || {}), demoCard: 'true' } })
    if (p.receiptStatus) { p.receiptStatus = 'approved'; p.reviewedAt = now() }
    applyPlanPayment(s, p)
    return { ok: true, payment: p }
  })
}

function reviewReceipt(paymentId, approve, note) {
  return mutate((s) => {
    const p = byId(s.payments, paymentId)
    if (!p || p.status !== 'pending' || p.receiptStatus !== 'review') return fail('notFound')
    if (approve) {
      Object.assign(p, { status: 'paid', method: p.meta?.saidPaidAtClub ? 'cash' : 'transfer', paidAt: now(), receiptStatus: 'approved', receiptNote: null, reviewedAt: now() })
      applyPlanPayment(s, p)
    } else {
      if (!note?.trim()) return fail('noteRequired')
      const { saidPaidAtClub: _said, ...meta } = p.meta || {}
      Object.assign(p, { receiptStatus: 'rejected', receiptNote: note.trim().slice(0, 280), reviewedAt: now(), meta })
    }
    return { ok: true }
  })
}

const NO_PREVIEW = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="240" viewBox="0 0 360 240"><rect width="360" height="240" rx="18" fill="#F6F2E9"/><text x="180" y="112" text-anchor="middle" font-family="Inter, sans-serif" font-size="16" fill="#2E5339">Comprobante recibido</text><text x="180" y="138" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" fill="#6E675C">Vista previa no disponible en la demo</text></svg>')}`

function receiptUrl(payment) {
  if (payment.receiptPath === 'sample') return { ok: true, url: SAMPLE_RECEIPT, type: 'image/svg+xml' }
  const f = receiptFiles.get(payment.id)
  return { ok: true, url: f?.url || NO_PREVIEW, type: f?.type || 'image/svg+xml' }
}

function saveSettings(fields) {
  return mutate((s) => {
    const clabe = (fields.clabe || '').replace(/\s/g, '')
    if (clabe && !/^\d{18}$/.test(clabe)) return fail('badClabe')
    s.settings = { ...s.settings, bankName: fields.bankName?.trim() || null, accountHolder: fields.accountHolder?.trim() || null, clabe: clabe || null }
    return { ok: true }
  })
}

/* ───────── Schedule (management) ───────── */
const DISCIPLINES = ['basics', 'dressage', 'jumping', 'ponies']
const ARENAS = ['main', 'covered', 'jumping']

function saveSlot(slot) {
  return mutate((s) => {
    const row = {
      weekday: Number(slot.weekday), time: slot.time, duration: Number(slot.duration) || 60, discipline: slot.discipline,
      level: slot.level, instructorId: slot.instructorId, arena: slot.arena, capacity: Number(slot.capacity), active: slot.active !== false,
    }
    if (!(row.weekday >= 0 && row.weekday <= 6) || !/^[0-2]\d:[0-5]\d$/.test(row.time || '') || !DISCIPLINES.includes(row.discipline) ||
      !LEVELS.includes(row.level) || !byId(s.instructors, row.instructorId) || !ARENAS.includes(row.arena) || !(row.capacity > 0)) return fail('missing')
    const existing = slot.id && byId(s.slots, slot.id)
    if (existing) Object.assign(existing, row)
    else s.slots.push({ id: nextId(s, 's'), ...row })
    return { ok: true }
  })
}

function saveInstructor(i) {
  return mutate((s) => {
    if (!i.name?.trim()) return fail('missing')
    const existing = i.id && byId(s.instructors, i.id)
    const row = { ...i, name: i.name.trim(), years: i.years === '' ? null : i.years }
    if (existing?.role === 'groom' && row.role !== 'groom') {
      for (const h of s.horses) if (h.groomId === i.id) Object.assign(h, { groomId: null, groomNote: '' })
    }
    if (existing) Object.assign(existing, row)
    else s.instructors.push({ id: nextId(s, 'i'), ...row })
    return { ok: true }
  })
}

function updateHorses(ids, { tag, groomId }) {
  return mutate((s) => {
    if (groomId && byId(s.instructors, groomId)?.role !== 'groom') return fail('missing')
    for (const horse of s.horses.filter((h) => ids.includes(h.id))) {
      if (tag) horse.tags = [...new Set([...(horse.tags || []), tag])]
      else if (horse.groomId !== groomId) Object.assign(horse, { groomId, groomNote: '' })
    }
  })
}

function saveHorse(h) {
  return mutate((s) => {
    const status = h.status || (h.type === 'boarded' ? 'boarded' : 'school')
    if (!h.name?.trim() || !HORSE_STATUSES.includes(status)) return fail('missing')
    const existing = h.id && byId(s.horses, h.id)
    const row = {
      noRent: !!h.noRent, favoriteInstructor: h.favoriteInstructor || null, tags: h.tags || [], groomId: h.groomId || null, groomNote: h.groomNote, rentTerms: h.rentTerms,
      public: h.public ?? true, bioEs: h.bioEs, bioEn: h.bioEn,
      name: h.name.trim(), status, type: status === 'boarded' ? 'boarded' : 'school',
      active: status === 'retired' ? false : h.active !== false,
      ownerFamilyId: status === 'boarded' || h.tags?.includes('privado') ? h.ownerFamilyId || null : null,
      salePrice: h.salePrice === '' || h.salePrice == null ? null : Number(h.salePrice),
      age: h.age === '' || h.age == null ? null : Number(h.age),
      breed: h.breed?.trim() || null, level: h.level || null, description: h.description?.trim() || null,
      birthYear: h.birthYear === '' || h.birthYear == null ? null : Number(h.birthYear),
      sex: h.sex || null, coat: h.coat?.trim() || null,
      heightCm: h.heightCm === '' || h.heightCm == null ? null : Number(h.heightCm),
      weightKg: h.weightKg === '' || h.weightKg == null ? null : Number(h.weightKg),
      photos: existing?.photos || [], // photos change only through upload / remove
    }
    if (existing) { Object.assign(existing, row); return { ok: true, id: existing.id } }
    const id = nextId(s, 'h')
    s.horses.push({ id, ...row })
    return { ok: true, id }
  })
}

/* ───────── Horse profile: daily ration and health ───────── */
function saveHorseCare({ horseId, feed = [], feedTimes, rationsPerDay, supplements, notes }) {
  return mutate((s) => {
    if (!byId(s.horses, horseId)) return fail('notFound')
    const lines = feed.filter((f) => f.type?.trim()).map((f) => ({ type: f.type.trim(), kg: Number(f.kg) || 0 }))
    s.horseCare ||= []
    const row = { horseId, feedTimes, feed: lines, rationsPerDay: Number(rationsPerDay) || null, supplements: supplements?.trim() || null, notes: notes?.trim() || null }
    const existing = s.horseCare.find((c) => c.horseId === horseId)
    if (existing) Object.assign(existing, row)
    else s.horseCare.push(row)
  })
}
function addHealth({ horseId, kind, doneOn, nextDue, note }) {
  return mutate((s) => {
    if (!byId(s.horses, horseId) || !HEALTH_KINDS.includes(kind) || !/^\d{4}-\d{2}-\d{2}$/.test(doneOn || '')) return fail('missing')
    s.horseHealth ||= []
    s.horseHealth.push({ id: nextId(s, 'hh'), horseId, kind, doneOn, nextDue: nextDue || null, note: note?.trim() || null })
  })
}
function updateHealth({ id, doneOn, nextDue, note }) {
  return mutate((s) => {
    const row = (s.horseHealth || []).find((x) => x.id === id)
    if (!row) return fail('notFound')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(doneOn || '')) return fail('missing')
    Object.assign(row, { doneOn, nextDue: nextDue || null, note: note?.trim() || null })
  })
}
function deleteHealth(id) {
  return mutate((s) => { s.horseHealth = (s.horseHealth || []).filter((x) => x.id !== id) })
}

/* ───────── Owner's panel: horses sold, payroll, expenses, modules ───────── */
function sellHorse({ horseId, price, buyer, date }) {
  return mutate((s) => {
    const horse = byId(s.horses, horseId)
    if (!horse) return fail('notFound')
    if (!(Number(price) >= 0) || price === '') return fail('missing')
    s.horseSales ||= []
    s.horseSales.push({ id: nextId(s, 'hs'), horseId, soldOn: date || todayKey(), price: Math.round(Number(price)), buyer: buyer?.trim() || null })
    Object.assign(horse, { status: 'sold', active: false })
    return { ok: true }
  })
}
// Demo photos stay in this browser as small data URLs.
async function uploadHorsePhoto(horseId, file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return fail('fileType')
  if (file.size > 8 * 1024 * 1024) return fail('fileTooBig')
  const url = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file) })
  return mutate((s) => {
    const horse = byId(s.horses, horseId)
    if (!horse) return fail('notFound')
    horse.photos = [...(horse.photos || []), url].slice(0, 12)
  })
}
/** A family adds a photo of its own boarded horse (the club can hide or delete it). */
async function addOwnHorsePhoto(horseId, file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return fail('fileType')
  if (file.size > 8 * 1024 * 1024) return fail('fileTooBig')
  const url = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file) })
  return mutate((s) => {
    const horse = byId(s.horses, horseId)
    if (!horse || horse.type !== 'boarded' || horse.ownerFamilyId !== s.session?.familyId) return fail('notFound')
    if ((horse.photos || []).length >= 12) return fail('tooManyPhotos')
    horse.photos = [...(horse.photos || []), url]
    horse.familyPhotos = [...(horse.familyPhotos || []), url]
  })
}
function setHorsePhotoHidden(horseId, path, hidden) {
  return mutate((s) => {
    const horse = byId(s.horses, horseId)
    if (!horse) return fail('notFound')
    const rest = (horse.hiddenPhotos || []).filter((p) => p !== path)
    horse.hiddenPhotos = hidden ? [...rest, path] : rest
  })
}
function removeHorsePhoto(horseId, path) {
  return mutate((s) => {
    const horse = byId(s.horses, horseId)
    if (!horse) return fail('notFound')
    horse.photos = (horse.photos || []).filter((p) => p !== path)
    horse.hiddenPhotos = (horse.hiddenPhotos || []).filter((p) => p !== path)
  })
}
const horsePhotoUrl = (path) => path

function saveEmployee(e) {
  return mutate((s) => {
    if (!e.name?.trim() || !(Number(e.salary) >= 0) || !['quincenal', 'mensual'].includes(e.frequency) || !/^\d{4}-\d{2}-\d{2}$/.test(e.nextPayDate || '')) return fail('missing')
    s.employees ||= []
    const existing = e.id && byId(s.employees, e.id)
    const row = { name: e.name.trim(), role: e.role || 'other', salary: Math.round(Number(e.salary)), frequency: e.frequency, nextPayDate: e.nextPayDate, workingDays: e.workingDays?.trim() || null, active: e.active !== false }
    if (existing) Object.assign(existing, row)
    else s.employees.push({ id: nextId(s, 'e'), ...row })
    return { ok: true, id: existing?.id || s.employees.at(-1).id }
  })
}
function paySalary({ employeeId, amount, method, date }) {
  return mutate((s) => {
    const emp = byId(s.employees || [], employeeId)
    if (!emp) return fail('notFound')
    if (!(Number(amount) >= 0) || !['cash', 'transfer', 'card'].includes(method)) return fail('missing')
    s.salaryPayments ||= []
    s.salaryPayments.push({ id: nextId(s, 'sp'), employeeId, paidOn: date || todayKey(), amount: Math.round(Number(amount)), method, periodDate: emp.nextPayDate })
    emp.nextPayDate = nextPayAfter(emp.nextPayDate, emp.frequency)
  })
}
function saveExpense(x) {
  return mutate((s) => {
    if (!(Number(x.amount) > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(x.spentOn || '')) return fail('missing')
    s.expenses ||= []
    const row = { spentOn: x.spentOn, categoryId: x.categoryId || null, amount: Math.round(Number(x.amount)), note: x.note?.trim() || null }
    const existing = x.id && byId(s.expenses, x.id)
    if (existing) Object.assign(existing, row)
    else s.expenses.push({ id: nextId(s, 'x'), ...row })
  })
}
function deleteExpense(id) {
  return mutate((s) => { s.expenses = (s.expenses || []).filter((x) => x.id !== id) })
}
function saveCategory(c) {
  return mutate((s) => {
    const name = c.name?.trim()
    if (!name) return fail('missing')
    s.expenseCategories ||= []
    if (s.expenseCategories.some((x) => x.id !== c.id && x.name.toLowerCase() === name.toLowerCase())) return fail('duplicate')
    const existing = c.id && byId(s.expenseCategories, c.id)
    if (existing) Object.assign(existing, { name, active: c.active !== false })
    else s.expenseCategories.push({ id: nextId(s, 'ec'), name, active: true })
  })
}
function saveModules(mods) {
  return mutate((s) => {
    s.settings = { ...s.settings, rentAll: mods.rentAll !== false, modulePayroll: Boolean(mods.modulePayroll), moduleProfit: Boolean(mods.moduleProfit), moduleSales: Boolean(mods.moduleSales), moduleShop: mods.moduleShop !== false }
  })
}

function savePromoteDemo(on) {
  return mutate((s) => { s.settings = { ...s.settings, promoteDemo: Boolean(on) } })
}

function cancelClassDate(slotId, date, reason) {
  return mutate((s) => {
    const slot = byId(s.slots, slotId)
    if (!slot || !slotRuns(slot, date)) return fail('notFound')
    if (date < todayKey()) return fail('past')
    s.cancellations ||= []
    const existing = s.cancellations.find((c) => c.slotId === slotId && c.date === date)
    if (existing) { if (!existing.replacedBy) existing.reason = reason || null }
    else s.cancellations.push({ id: nextId(s, 'sc'), slotId, date, reason: reason || null, createdAt: now() })
    let cancelled = 0
    for (const b of s.bookings.filter((x) => x.slotId === slotId && x.date === date && x.status === 'booked')) {
      Object.assign(b, { status: 'cancelled', cancelledByClub: true, cancelledAt: now() })
      releaseBooking(s, b)
      cancelled++
    }
    return { ok: true, cancelled }
  })
}

function reopenClassDate(slotId, date) {
  return mutate((s) => {
    s.cancellations = (s.cancellations || []).filter((c) => !(c.slotId === slotId && c.date === date && !c.replacedBy))
    return { ok: true }
  })
}

/* ───────── Schedule in bulk: many classes at once, series edits, ranges, closed days ───────── */
const TIME_RE = /^[0-2]\d:[0-5]\d$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const SLOT_FIELDS = ['time', 'duration', 'discipline', 'level', 'instructorId', 'arena', 'capacity', 'active']
function slotWith(slot, fields) {
  const out = { ...slot }
  for (const k of SLOT_FIELDS) if (fields[k] !== undefined && fields[k] !== null && fields[k] !== '') out[k] = ['duration', 'capacity'].includes(k) ? Number(fields[k]) : fields[k]
  return out
}
const seriesRows = (s, slot) => {
  const series = slot.seriesId || slot.id
  return s.slots.filter((x) => x.id === slot.id || x.id === series || x.seriesId === series)
}
const moveBookings = (s, fromId, toId, test) => s.bookings.forEach((b) => { if (b.slotId === fromId && test(b.date)) b.slotId = toId })

function createClasses({ weekdays = [], times = [], duration, discipline, level, instructorId, arena, capacity, startsOn, endsOn }) {
  return mutate((s) => {
    const days = [...new Set(weekdays.map(Number))].filter((d) => d >= 0 && d <= 6 && !(s.settings?.closedWeekdays ?? [1]).includes(d))
    const hours = [...new Set(times)].filter((x) => TIME_RE.test(x || ''))
    if (!days.length || !hours.length || !DISCIPLINES.includes(discipline) || !LEVELS.includes(level) || !byId(s.instructors, instructorId) ||
      !ARENAS.includes(arena) || !(Number(capacity) > 0) || !DATE_RE.test(startsOn || '') || (endsOn && (!DATE_RE.test(endsOn) || endsOn < startsOn))) return fail('missing')
    let count = 0
    for (const weekday of days) {
      for (const time of hours) {
        s.slots.push({ id: nextId(s, 's'), weekday, time, duration: Number(duration) || 60, discipline, level, instructorId, arena,
          capacity: Number(capacity), active: true, startsOn, endsOn: endsOn || null, seriesId: null })
        count++
      }
    }
    return { ok: true, count }
  })
}

function editClass({ slotId, date, scope, fields = {} }) {
  return mutate((s) => {
    const v = byId(s.slots, slotId)
    if (!v || !['one', 'following', 'all'].includes(scope)) return fail('notFound')
    if (scope !== 'all') {
      if (!date || !slotRuns(v, date)) return fail('notFound')
      if (date < todayKey()) return fail('past')
    }
    if (isOneOff(v) && scope === 'one') scope = 'all'
    const series = v.seriesId || v.id
    const today = todayKey()
    // Families booked from today on see "Cambio de horario" when the time changes.
    const markMoved = (fromTime, slotIdNow, test) => {
      for (const b of s.bookings) {
        if (b.slotId === slotIdNow && b.status === 'booked' && b.date >= today && test(b.date)) b.movedFrom ||= fromTime
      }
    }
    const apply = (row, test = () => true) => {
      const before = row.time
      Object.assign(row, slotWith(row, fields))
      if (row.time !== before) markMoved(before, row.id, test)
    }
    if (scope === 'all') { seriesRows(s, v).forEach((row) => apply(row)); return { ok: true, id: v.id } }
    s.cancellations ||= []
    if (scope === 'one') {
      if (s.cancellations.some((c) => c.slotId === v.id && c.date === date)) return fail('classCancelled')
      const n = { ...slotWith(v, fields), id: nextId(s, 's'), startsOn: date, endsOn: date, seriesId: null }
      s.slots.push(n)
      s.cancellations.push({ id: nextId(s, 'sc'), slotId: v.id, date, reason: null, replacedBy: n.id, createdAt: now() })
      moveBookings(s, v.id, n.id, (d) => d === date)
      if (n.time !== v.time) markMoved(v.time, n.id, (d) => d === date)
      return { ok: true, id: n.id }
    }
    if (fields.end) {
      let cancelled = 0
      for (const seg of seriesRows(s, v).filter((x) => !x.endsOn || x.endsOn >= date)) {
        for (const b of s.bookings.filter((x) => x.slotId === seg.id && x.date >= date && x.status === 'booked')) {
          Object.assign(b, { status: 'cancelled', cancelledByClub: true, cancelledAt: now() })
          releaseBooking(s, b)
          cancelled++
        }
        seg.endsOn = addDays(date, -1)
      }
      return { ok: true, cancelled }
    }
    seriesRows(s, v).filter((x) => x.id !== v.id && x.startsOn && x.startsOn > date).forEach((row) => apply(row))
    if (v.startsOn && v.startsOn >= date) { apply(v); return { ok: true, id: v.id } }
    const n = { ...slotWith(v, fields), id: nextId(s, 's'), startsOn: date, endsOn: v.endsOn || null, seriesId: series }
    s.slots.push(n)
    Object.assign(v, { endsOn: addDays(date, -1), seriesId: series })
    moveBookings(s, v.id, n.id, (d) => d >= date)
    if (n.time !== v.time) markMoved(v.time, n.id, (d) => d >= date)
    s.cancellations.forEach((c) => { if (c.slotId === v.id && c.date >= date) c.slotId = n.id })
    return { ok: true, id: n.id }
  })
}

const eachDay = (from, to, fn) => { for (let d = from; d <= to; d = addDays(d, 1)) fn(d) }

function cancelRangeIn(s, from, to, reason) {
  let classes = 0
  let bookings = 0
  s.cancellations ||= []
  eachDay(from, to, (d) => {
    for (const slot of s.slots.filter((x) => x.active !== false && slotRuns(x, d) && !s.cancellations.some((c) => c.slotId === x.id && c.date === d))) {
      s.cancellations.push({ id: nextId(s, 'sc'), slotId: slot.id, date: d, reason: reason?.trim() || null, createdAt: now() })
      for (const b of s.bookings.filter((x) => x.slotId === slot.id && x.date === d && x.status === 'booked')) {
        Object.assign(b, { status: 'cancelled', cancelledByClub: true, cancelledAt: now() })
        releaseBooking(s, b)
        bookings++
      }
      classes++
    }
  })
  return { classes, bookings }
}

function cancelClassRange({ from, to, reason }) {
  return mutate((s) => {
    if (!DATE_RE.test(from || '') || !DATE_RE.test(to || '') || to < from || daysBetween(from, to) > 366) return fail('missing')
    if (from < todayKey()) return fail('past')
    return { ok: true, ...cancelRangeIn(s, from, to, reason) }
  })
}

function copyWeek({ week, from, to }) {
  return mutate((s) => {
    if (!DATE_RE.test(week || '') || !DATE_RE.test(from || '') || !DATE_RE.test(to || '') || to < from) return fail('missing')
    let created = 0
    let skipped = 0
    const source = []
    eachDay(week, addDays(week, 6), (d) => {
      source.push(...s.slots.filter((x) => x.active !== false && slotRuns(x, d) &&
        !(s.cancellations || []).some((c) => c.slotId === x.id && c.date === d && c.replacedBy)))
    })
    for (const sl of source.sort((a, b) => a.time.localeCompare(b.time))) {
      const taken = s.slots.some((x) => x.active !== false && x.weekday === sl.weekday && x.time === sl.time && x.arena === sl.arena &&
        (x.startsOn || '0000-00-00') <= to && (x.endsOn || '9999-12-31') >= from)
      if (taken) { skipped++; continue }
      s.slots.push({ ...sl, id: nextId(s, 's'), startsOn: from, endsOn: to, seriesId: null })
      created++
    }
    return { ok: true, created, skipped }
  })
}

function saveReminderSettings({ remindersOn, boardingDueDay, reminderNote }) {
  return mutate((s) => {
    const day = Math.round(Number(boardingDueDay))
    if (!(day >= 1 && day <= 28)) return fail('missing')
    s.settings = { ...s.settings, remindersOn: Boolean(remindersOn), boardingDueDay: day, reminderNote: reminderNote?.trim() || null }
  })
}
function saveClosedWeekdays(weekdays) {
  return mutate((s) => {
    s.settings = { ...s.settings, closedWeekdays: [...new Set(weekdays.map(Number))].filter((d) => d >= 0 && d <= 6).sort() }
    return { ok: true, ...cancelClosedWeekdays(s) }
  })
}
/** Same as set_closed_weekdays(): booked classes from now on, on a closed weekday, are cancelled by the club. */
function cancelClosedWeekdays(s) {
  const closed = closedWeekdays(s)
  const today = todayKey()
  let bookings = 0
  const classes = new Set()
  for (const b of s.bookings.filter((x) => x.status === 'booked' && x.date >= today && closed.includes(weekdayOf(x.date)))) {
    const slot = byId(s.slots, b.slotId)
    if (!slot || hoursUntil(b.date, slot.time) <= 0) continue
    Object.assign(b, { status: 'cancelled', cancelledByClub: true, cancelledAt: now() })
    releaseBooking(s, b)
    classes.add(`${b.slotId}|${b.date}`)
    bookings++
  }
  return { classes: classes.size, bookings }
}
function addClosedDates({ from, to, note }) {
  return mutate((s) => {
    if (!DATE_RE.test(from || '') || !DATE_RE.test(to || '') || to < from || daysBetween(from, to) > 366) return fail('missing')
    const today = todayKey()
    const res = to >= today ? cancelRangeIn(s, from < today ? today : from, to, note) : { classes: 0, bookings: 0 }
    s.closedDates ||= []
    const id = nextId(s, 'cd')
    s.closedDates.push({ id, startsOn: from, endsOn: to, note: note?.trim() || null })
    return { ok: true, id, ...res }
  })
}
function deleteClosedDate(id) {
  return mutate((s) => { s.closedDates = (s.closedDates || []).filter((c) => c.id !== id) })
}

function markClassAttended(slotId, date) {
  return mutate((s) => {
    let marked = 0
    for (const b of s.bookings.filter((x) => x.slotId === slotId && x.date === date && x.status === 'booked')) {
      b.status = 'attended'
      marked++
    }
    return { ok: true, marked }
  })
}

/**
 * The website's form when there's no database: the same checks as send_contact_message() in SQL, and the message
 * lands in the demo's data (Dirección → Mensajes). Works before the demo has opened in this tab.
 */
export function addContactMessage(fields) {
  if (!state) state = load() || persist(createSeed())
  const name = String(fields.name || '').trim().slice(0, 120)
  const phone = String(fields.phone || '').trim().slice(0, 40) || null
  const email = String(fields.email || '').trim().toLowerCase().slice(0, 160) || null
  if (String(fields.website || '').trim()) return { ok: true } // a bot filled the hidden field
  if (!name) return fail('missing')
  if (!phone && !email) return fail('contactRequired')
  if (email && !EMAIL_RE.test(email)) return fail('badEmail')
  if (phone && phone.replace(/\D/g, '').length < 8) return fail('badPhone')
  let channel = fields.channel === 'email' ? 'email' : 'whatsapp'
  if (channel === 'whatsapp' && !phone) channel = 'email'
  if (channel === 'email' && !email) channel = 'whatsapp'
  return mutate((s) => {
    s.contactMessages ||= []
    const hourAgo = Date.now() - 3600000
    const recent = s.contactMessages.filter((m) => new Date(m.createdAt).getTime() > hourAgo && ((phone && m.phone === phone) || (email && m.email === email)))
    if (recent.length >= 5) return fail('tooMany')
    s.contactMessages.unshift({
      id: nextId(s, 'cm'), name, phone, email, channel, service: String(fields.service || '').slice(0, 60) || null,
      message: String(fields.message || '').trim().slice(0, 2000), page: String(fields.page || '').slice(0, 200) || null,
      lang: ['en', 'fr', 'ru'].includes(fields.lang) ? fields.lang : 'es', status: 'new', createdAt: now(), answeredAt: null,
      source: fields.source && typeof fields.source === 'object' && Object.keys(fields.source).length ? fields.source : null,
    })
    return { ok: true }
  })
}

/**
 * "Pagar" on the website when there's no database: the same rules as web_enroll() in SQL. The family (found by email
 * or created), the rider, the plan from its start date or the class, and the charge, in the demo's data.
 */
export function webEnroll(fields) {
  if (!state) state = load() || persist(createSeed())
  const option = String(fields.option || '')
  const email = String(fields.email || '').trim().toLowerCase()
  const contact = String(fields.contact || '').trim().slice(0, 120)
  const phone = String(fields.phone || '').trim().slice(0, 40) || null
  const riderName = String(fields.rider?.name || '').trim().slice(0, 80)
  const age = fields.rider?.age == null || fields.rider.age === '' ? null : Number(fields.rider.age)
  if (String(fields.website || '').trim()) return { ok: true, bot: true }
  if (!['trial', 'single', '4', '8', '12', 'pack_5', 'pack_10', 'pack_15', 'pack_20'].includes(option)) return fail('badPlan')
  if (!riderName || !contact) return fail('missing')
  if (!EMAIL_RE.test(email)) return fail('badEmail')
  if (phone && phone.replace(/\D/g, '').length < 8) return fail('badPhone')
  if (age != null && !(age >= 2 && age <= 99)) return fail('missing')
  const today = todayKey()
  let start = /^\d{4}-\d{2}-\d{2}$/.test(fields.start || '') ? fields.start : today
  if (start < today) start = today
  const pack = option.startsWith('pack_') ? Number(option.slice(5)) : null
  const classes = pack || option === 'trial' || option === 'single' ? null : Number(option)
  const price = pack ? SITE_PRICES[option] : classes ? planPrice(classes) : CLASS_PRICES[option]
  if (!price) return fail('badPlan')
  return mutate((s) => {
    const hourAgo = Date.now() - 3600000
    if (s.payments.filter((p) => p.meta?.web && new Date(p.createdAt).getTime() > hourAgo).length >= 5) return fail('tooMany')
    let family = s.families.find((f) => f.email?.toLowerCase() === email)
    let newFamily = false
    if (family && (family.active === false || family.deletedAt)) return fail('accountBlocked')
    if (!family) {
      family = { id: nextId(s, 'f'), name: familyNameFor(contact), contact, email, phone: phone || '', active: true, selfSignup: true }
      s.families.push(family)
      newFamily = true
    } else if (phone && !family.phone) family.phone = phone
    let rider = s.riders.find((r) => r.familyId === family.id && r.active !== false && r.name.toLowerCase() === riderName.toLowerCase())
    if (!rider) {
      rider = { id: nextId(s, 'r'), familyId: family.id, name: riderName, age, level: 'beginner', active: true, planClasses: null, planStart: null }
      s.riders.push(rider)
    } else if (age != null && rider.age !== age) rider.age = age
    let payment
    if (pack) {
      // A package: one charge; the family's package appears when it's paid (applyPlanPayment).
      payment = { id: nextId(s, 'pay'), familyId: family.id, service: 'pack', amount: price, status: 'pending', method: null, createdAt: now(), paidAt: null,
        meta: { kind: 'pack', classes: pack, riderId: rider.id, web: true, lang: fields.lang === 'en' ? 'en' : 'es' } }
      s.payments.push(payment)
    } else if (classes) {
      if (s.payments.some((p) => p.familyId === family.id && p.service === 'plan' && p.status === 'pending' && p.meta?.riderId === rider.id && p.receiptStatus === 'review')) return fail('pendingExists')
      const period = periodOf(start, start > today ? start : today)
      const month = monthKeyOf(period.startsOn)
      payment = s.payments.find((p) => p.familyId === family.id && p.service === 'plan' && p.status === 'pending' && p.meta?.riderId === rider.id && p.meta?.kind !== 'upgrade' && p.meta?.month === month)
      if (!payment) {
        payment = { id: nextId(s, 'pay'), familyId: family.id, service: 'plan', amount: price, status: 'pending', method: null, createdAt: now(), paidAt: null,
          meta: { riderId: rider.id, classes, month, start: period.startsOn, web: true, lang: fields.lang === 'en' ? 'en' : 'es' } }
        s.payments.push(payment)
      } else payment.meta = { ...payment.meta, web: true }
      const res = setPlanIn(s, rider.id, classes, start)
      if (!res.ok) return res
    } else {
      payment = { id: nextId(s, 'pay'), familyId: family.id, service: 'class', amount: price, status: 'pending', method: null, createdAt: now(), paidAt: null,
        meta: { riderId: rider.id, kind: option, date: start, web: true, lang: fields.lang === 'en' ? 'en' : 'es' } }
      s.payments.push(payment)
    }
    return { ok: true, payment_id: payment.id, amount: payment.amount, family_id: family.id, family_name: family.name, rider_id: rider.id, new_family: newFamily, option, start }
  })
}

/** A receipt from the website for one of its charges → "Por revisar". */
export function webReceipt(paymentId, file) {
  if (!state) state = load() || persist(createSeed())
  if (!file || file.size > RECEIPT_MAX_BYTES) return fail('fileTooBig')
  return mutate((s) => {
    const p = byId(s.payments, paymentId)
    if (!p || p.status !== 'pending' || !p.meta?.web || p.receiptStatus === 'review') return fail('notFound')
    keepFile(paymentId, file)
    Object.assign(p, { receiptPath: `web/${paymentId}/${file.name}`, receiptStatus: 'review', receiptNote: null, receiptUploadedAt: now(), reviewedAt: null })
    return { ok: true }
  })
}

/** "En el club" on the website (demo): the web charge is marked to be paid at the office. */
export function webPayAtClub(paymentId) {
  if (!state) state = load() || persist(createSeed())
  return mutate((s) => {
    const p = byId(s.payments, paymentId)
    if (!p || p.status !== 'pending' || !p.meta?.web) return fail('notFound')
    p.meta = { ...(p.meta || {}), payAtClub: todayKey() }
    return { ok: true }
  })
}

/** "Tarjeta" on the website (demo): no Mercado Pago here, so the web charge is simply marked paid by card. */
export function webCardDemo(paymentId) {
  if (!state) state = load() || persist(createSeed())
  return mutate((s) => {
    const p = byId(s.payments, paymentId)
    if (!p || p.status !== 'pending' || !p.meta?.web) return fail('notFound')
    Object.assign(p, { status: 'paid', method: 'card', paidAt: now(), meta: { ...(p.meta || {}), demoCard: 'true' } })
    applyPlanPayment(s, p)
    return { ok: true }
  })
}

/* ───────── Tienda: the same rules as shop_order() and admin_shop_*() in SQL ───────── */

/** The catalog for the website when there's no database (works before the demo has opened in this tab). */
export function demoShop() {
  if (!state) state = load() || persist(createSeed())
  const on = state.settings?.moduleShop !== false
  return { on, products: on ? structuredClone((state.shopProducts || []).filter((p) => p.active !== false)) : [] }
}

/** Every line against the stock at once; in-stock pieces are taken, sizes at 0 of a product that takes orders are "bajo pedido". */
function shopOrderIn(s, { items, name, phone, email, familyId, web, lang }) {
  if (s.settings?.moduleShop === false) return fail('notFound')
  if (!Array.isArray(items) || !items.length || items.length > 20) return fail('emptyCart')
  const lines = []
  let total = 0; let later = 0
  for (const it of items) {
    // FreeRide pieces go through a wish list (an order with them only comes from the panel's "Convertir en pedido").
    if (it.fre) return fail('wishOnly')
    const p = (s.shopProducts || []).find((x) => (x.id === it.product || x.slug === it.product) && x.active !== false)
    const v = p?.variants.find((x) => x.size === it.size)
    const qty = Number(it.qty) || 1
    if (!p || !v || qty < 1 || qty > 10) return fail('out_of_stock', { line: { product: it.product, size: it.size } })
    let order = false
    if (stockNum(v) >= qty) v.stock -= qty
    else if (stockNum(v) === 0 && p.takesOrders && qty <= ORDER_MAX) order = true
    else return fail('out_of_stock', { line: { product: p.slug, size: v.size, name: p.name, color: p.colorName, left: stockNum(v) } })
    const unit = unitPrice(p, v)
    total += unit * qty
    if (order) later += unit * qty
    lines.push({ productId: p.id, slug: p.slug, name: p.name, color: p.colorName, size: v.size, qty, unit, list: listPrice(p, v), onOrder: order, photo: p.photos?.[0] || null })
  }
  const amount = total - later + Math.ceil(later / 2)
  const number = Math.max(1023, ...(s.shopOrders || []).map((o) => o.number)) + 1
  const order = { id: nextId(s, 'so'), number, familyId, name, phone, email, items: lines, total, status: 'nuevo', note: null, createdAt: now() }
  ;(s.shopOrders ||= []).unshift(order)
  const payment = { id: nextId(s, 'pay'), familyId, service: 'shop', amount, status: 'pending', method: null, createdAt: now(), paidAt: null,
    meta: { order: order.id, number, kind: 'shop', lang: lang === 'en' ? 'en' : 'es', ...(web ? { web: true } : {}) } }
  s.payments.push(payment)
  return { ok: true, order: order.id, number, payment_id: payment.id, amount, total }
}

/** "Pagar" in the website's cart without a database: the family found by email or created, then the order. */
export function webShopOrder(fields) {
  if (!state) state = load() || persist(createSeed())
  const email = String(fields.email || '').trim().toLowerCase()
  const name = String(fields.name || '').trim().slice(0, 120)
  const phone = String(fields.phone || '').trim().slice(0, 40)
  if (String(fields.website || '').trim()) return { ok: true, bot: true }
  if (!name) return fail('missing')
  if (!EMAIL_RE.test(email)) return fail('badEmail')
  if (phone.replace(/\D/g, '').length < 8) return fail('badPhone')
  return mutate((s) => {
    const hourAgo = Date.now() - 3600000
    if (s.payments.filter((p) => p.meta?.web && new Date(p.createdAt).getTime() > hourAgo).length >= 5) return fail('tooMany')
    let family = s.families.find((f) => f.email?.toLowerCase() === email)
    if (family && (family.active === false || family.deletedAt)) return fail('accountBlocked')
    if (!family) {
      family = { id: nextId(s, 'f'), name: familyNameFor(name), contact: name, email, phone, active: true, selfSignup: true }
      s.families.push(family)
    } else if (phone && !family.phone) family.phone = phone
    const r = shopOrderIn(s, { items: fields.items, name, phone, email, familyId: family.id, web: true, lang: fields.lang })
    return r.ok ? { ...r, family_name: family.name } : r
  })
}

/* ───────── FreeRide's catalog: the same rules as public_fre_catalog() in SQL ───────── */

const freVisible = (s) => (s.freCatalog || []).filter((r) => r.active && !r.hidden && !(s.settings?.freHiddenTypes || []).includes(r.type))
// "Para tu caballo" is its own tab only with 4 or more products; otherwise they show under Accesorios.
const freShown = (s) => {
  const rows = freVisible(s)
  const horseTab = rows.filter((r) => r.category === 'horse').length >= 4
  return horseTab ? rows : rows.map((r) => (r.category === 'horse' ? { ...r, category: 'accessories' } : r))
}

/** The catalog for the website and the app without a database, a page at a time, with the counts for the tabs. */
export function demoFre(p = {}) {
  if (!state) state = load() || persist(createSeed())
  const s = state
  if (s.settings?.moduleShop === false) return { total: 0, items: [], categories: {}, colors: [], sizes: [] }
  const factor = s.settings?.freMxnFactor ?? FRE_DEFAULTS.factor
  const discount = s.settings?.freDiscount ?? FRE_DEFAULTS.discount
  const base = freShown(s).map((r) => ({ ...r, audience: r.audienceOverride || r.audience || 'women', sizeKeys: [...new Set(r.variants.filter((v) => v.available).map((v) => sizeKey(v.size)))] }))
  const aud = ['women', 'men', 'kids'].includes(p.audience) ? p.audience : null
  const sizes = Array.isArray(p.sizes) ? p.sizes : []
  const colors = Array.isArray(p.colors) ? p.colors.map((c) => String(c).toLowerCase()) : []
  const tab = base.filter((r) => (!p.category || r.category === p.category) && (!aud || r.audience === aud || r.audience === 'all'))
  const words = Array.isArray(p.words) ? p.words : []
  const filt = tab.filter((r) => (!p.handle || r.handle === p.handle)
    && (!sizes.length || r.sizeKeys.some((k) => sizes.includes(k))) && (!colors.length || r.colors.some((c) => colors.includes(c.toLowerCase())))
    && (!words.length || matchesWords(`${r.title} ${r.colors.join(' ')} ${r.type}`, words)))
  const off = Math.max(0, Number(p.offset) || 0)
  const lim = Math.min(60, Math.max(1, Number(p.limit) || 24))
  const count = (list) => list.reduce((m, x) => ({ ...m, [x]: (m[x] || 0) + 1 }), {})
  const colorCount = count(tab.flatMap((r) => r.colors))
  return {
    factor, discount, total: filt.length,
    items: structuredClone(filt.slice(off, off + lim)).map((r) => {
      const price = frePrice(r.priceUsd, r.compareUsd, factor, discount)
      return { handle: r.handle, title: r.title, category: r.category, audience: r.audience, colors: r.colors, sizes: r.sizes, extras: r.extras || [], variants: r.variants, priceUsd: r.priceUsd, compareUsd: r.compareUsd,
        images: p.handle ? r.images : r.images.slice(0, 6), imagesBg: p.handle ? r.imagesBg || [] : (r.imagesBg || []).slice(0, 6), url: r.url, unit: price.unit, list: price.list, onSale: price.sale }
    }),
    categories: count(base.map((r) => r.category)),
    sizes: [...new Set(tab.filter((r) => (aud === 'kids') === (r.audience === 'kids')).flatMap((r) => r.sizeKeys))],
    colors: Object.keys(colorCount).sort((a, b) => colorCount[b] - colorCount[a] || a.localeCompare(b)).slice(0, 40),
  }
}

/** Dirección → Tienda → Catálogo FreeRide: every row (hidden ones too). */
function loadFreCatalog() {
  return { ok: true, rows: structuredClone(state.freCatalog || []) }
}
function saveFreSettings({ factor, discount, hiddenTypes }) {
  return mutate((s) => {
    const next = { ...s.settings }
    if (factor !== undefined) { if (!(Number(factor) > 0)) return fail('missing'); next.freMxnFactor = Number(factor) }
    if (discount !== undefined) { if (!(Number(discount) >= 0 && Number(discount) < 100)) return fail('missing'); next.freDiscount = Number(discount) }
    if (hiddenTypes !== undefined) next.freHiddenTypes = [...new Set(hiddenTypes)]
    s.settings = next
    return { ok: true }
  })
}
function setFreHidden(handle, hidden) {
  return mutate((s) => {
    const r = (s.freCatalog || []).find((x) => x.handle === handle)
    if (!r) return fail('notFound')
    r.hidden = Boolean(hidden)
    return { ok: true }
  })
}
/** Management corrects who a FreeRide product is for (kept over the daily copy). */
function setFreAudience(handle, audience) {
  return mutate((s) => {
    const r = (s.freCatalog || []).find((x) => x.handle === handle)
    if (!r || (audience && !['women', 'men', 'kids', 'all'].includes(audience))) return fail('notFound')
    r.audienceOverride = audience && audience !== r.audience ? audience : null
    return { ok: true }
  })
}
/** "Actualizar catálogo": the demo has no FreeRide to ask, so it only stamps the time. */
function syncFre() {
  return mutate((s) => {
    s.settings = { ...s.settings, freLastSync: now(), freLastCount: (s.freCatalog || []).filter((r) => r.active).length, freLastError: null }
    return { ok: true, count: s.settings.freLastCount, unmapped: (s.freCatalog || []).filter((r) => r.active && !r.mapped).length }
  })
}

/* ───────── Wish lists: the same rules as send_wishlist() and admin_wishlist_*() in SQL ───────── */

const sameExtra = (a, b) => { const x = a || {}; const y = b || {}; return Object.keys({ ...x, ...y }).every((k) => (x[k] || '') === (y[k] || '')) }
/** Every piece against the FreeRide copy, priced as the shop shows it (the estimate Mara confirms). */
function wishLinesIn(s, items) {
  if (!Array.isArray(items) || !items.length || items.length > 30) return fail('emptyCart')
  const factor = s.settings?.freMxnFactor ?? FRE_DEFAULTS.factor
  const discount = s.settings?.freDiscount ?? FRE_DEFAULTS.discount
  const shown = freShown(s)
  const lines = []
  for (const it of items) {
    const r = shown.find((x) => x.handle === it.fre)
    const qty = Number(it.qty) || 1
    const extra = it.extra && typeof it.extra === 'object' ? it.extra : null // a line from before the options matches any of them
    const ok = r && qty >= 1 && qty <= ORDER_MAX && r.variants.some((v) => (v.size || '') === (it.size || '') && (v.color || '') === (it.color || '') && v.available
      && (!extra || sameExtra(v.extra, extra)))
    if (!ok) return fail('out_of_stock', { line: { product: `fre:${it.fre}`, size: it.size, name: r?.title, color: it.color } })
    lines.push({ handle: r.handle, name: r.title, color: it.color || '', size: it.size || '', extra: extra || {}, qty, unit: frePrice(r.priceUsd, r.compareUsd, factor, discount).unit, photo: r.images[0] || null, url: r.url })
  }
  return { ok: true, lines }
}
function wishlistIn(s, { items, name, phone, email, note, lang, familyId }) {
  if (s.settings?.moduleShop === false) return fail('notFound')
  const res = wishLinesIn(s, items)
  if (!res.ok) return res
  const hourAgo = Date.now() - 3600000
  if ((s.shopWishlists || []).filter((w) => new Date(w.createdAt).getTime() > hourAgo && ((phone && w.phone === phone) || (email && w.email === email))).length >= 5) return fail('tooMany')
  const total = res.lines.reduce((a, l) => a + l.unit * l.qty, 0)
  const number = Math.max(100, ...(s.shopWishlists || []).map((w) => w.number)) + 1
  const list = { id: nextId(s, 'wl'), number, familyId: familyId || null, name, phone: phone || null, email: email || null, note: note || null,
    items: res.lines, totalEstimate: total, status: 'nueva', orderId: null, lang: lang === 'en' ? 'en' : 'es', createdAt: now() }
  ;(s.shopWishlists ||= []).unshift(list)
  return { ok: true, id: list.id, number, total, items: res.lines, name }
}

/** "Enviar a Mara" on the website without a database. */
export function webWishlist(fields) {
  if (!state) state = load() || persist(createSeed())
  if (String(fields.website || '').trim()) return { ok: true, bot: true }
  const name = String(fields.name || '').trim().slice(0, 120)
  const phone = String(fields.phone || '').trim().slice(0, 40)
  const email = String(fields.email || '').trim().toLowerCase()
  if (!name) return fail('missing')
  if (phone.replace(/\D/g, '').length < 8) return fail('badPhone')
  if (email && !EMAIL_RE.test(email)) return fail('badEmail')
  return mutate((s) => wishlistIn(s, { ...fields, name, phone, email: email || null, note: String(fields.note || '').trim().slice(0, 1000) }))
}

/** The family's list from the app: their details are known. */
function sendWishlist({ items, note, lang }) {
  return mutate((s) => {
    const f = byId(s.families, s.session?.familyId)
    if (!f) return fail('notFound')
    return wishlistIn(s, { items, note: String(note || '').trim() || null, lang, name: f.contact, phone: f.phone, email: f.email, familyId: f.id })
  })
}
function setWishlistStatus(id, status) {
  return mutate((s) => {
    const w = byId(s.shopWishlists || [], id)
    if (!w || w.status === 'convertida' || !['nueva', 'cotizada', 'cerrada'].includes(status)) return fail('notFound')
    w.status = status
    return { ok: true }
  })
}
/** The list → an order with Mara's final prices (all "sobre pedido") and the 50 % charge. */
function convertWishlist(id, { lines, email }) {
  return mutate((s) => {
    const w = byId(s.shopWishlists || [], id)
    if (!w || w.status === 'convertida') return fail('notFound')
    if (!Array.isArray(lines) || !lines.length) return fail('emptyCart')
    const items = []
    for (const x of lines) {
      const src = w.items[x.i]
      const unit = Number(x.unit)
      const qty = Number(x.qty ?? src?.qty)
      if (!src || !(unit >= 0) || x.unit === '' || !(qty >= 1 && qty <= 10)) return fail('missing')
      items.push({ fre: true, slug: `fre:${src.handle}`, name: src.name, color: src.color, size: src.size, extra: src.extra || {}, qty, unit: Math.round(unit), list: Math.max(Math.round(unit), src.unit), onOrder: true, photo: src.photo, url: src.url })
    }
    let family = w.familyId ? byId(s.families, w.familyId) : null
    if (!family) {
      const mail = String(email || w.email || '').trim().toLowerCase()
      if (!EMAIL_RE.test(mail)) return fail('badEmail')
      family = s.families.find((f) => f.email?.toLowerCase() === mail)
      if (!family) {
        family = { id: nextId(s, 'f'), name: familyNameFor(w.name), contact: w.name, email: mail, phone: w.phone, active: true, selfSignup: true }
        s.families.push(family)
      }
    }
    const total = items.reduce((a, l) => a + l.unit * l.qty, 0)
    const amount = Math.ceil(total / 2)
    const number = Math.max(1023, ...(s.shopOrders || []).map((o) => o.number)) + 1
    const order = { id: nextId(s, 'so'), number, familyId: family.id, name: w.name, phone: w.phone || family.phone, email: w.email || family.email, items, total, status: 'nuevo', note: null, createdAt: now() }
    ;(s.shopOrders ||= []).unshift(order)
    const payment = { id: nextId(s, 'pay'), familyId: family.id, service: 'shop', amount, status: 'pending', method: null, createdAt: now(), paidAt: null,
      meta: { order: order.id, number, kind: 'shop', lang: w.lang, wishlist: w.number } }
    s.payments.push(payment)
    Object.assign(w, { status: 'convertida', orderId: order.id, familyId: family.id })
    return { ok: true, order: order.id, number, payment_id: payment.id, amount, total, email: family.email }
  })
}

/** The family's own order from the app: their details are known. */
function placeShopOrder({ items, lang }) {
  return mutate((s) => {
    const f = byId(s.families, s.session?.familyId)
    if (!f) return fail('notFound')
    return shopOrderIn(s, { items, name: f.contact, phone: f.phone, email: f.email, familyId: f.id, web: false, lang })
  })
}

/** Management: the order's next step. Cancel returns the in-stock pieces and drops unpaid charges; "listo" adds the balance. */
function setShopOrderStatus(orderId, status) {
  return mutate((s) => {
    const o = byId(s.shopOrders || [], orderId)
    if (!o || o.status === 'cancelado' || !['nuevo', 'apartado', 'pagado', 'pedido_a_fre', 'listo', 'entregado', 'cancelado'].includes(status)) return fail('notFound')
    let balance = 0
    if (status === 'cancelado') {
      if (o.status === 'entregado') return fail('notFound')
      for (const l of o.items) {
        if (l.onOrder) continue
        const v = byId(s.shopProducts, l.productId)?.variants.find((x) => x.size === l.size)
        if (v) v.stock = stockNum(v) + l.qty
      }
      s.payments = s.payments.filter((p) => !(p.service === 'shop' && p.meta?.order === o.id && p.status === 'pending'))
    } else if (status === 'listo') {
      const charged = s.payments.filter((p) => p.service === 'shop' && p.meta?.order === o.id).reduce((n, p) => n + p.amount, 0)
      balance = o.total - charged
      if (balance > 0 && o.familyId) {
        s.payments.push({ id: nextId(s, 'pay'), familyId: o.familyId, service: 'shop', amount: balance, status: 'pending', method: null, createdAt: now(), paidAt: null,
          meta: { order: o.id, number: o.number, kind: 'shop_balance' } })
      }
    }
    o.status = status
    return { ok: true, balance: Math.max(0, balance) }
  })
}

const slugify = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'producto'

/** Management: create or edit a product with its sizes and photos. */
function saveShopProduct(p) {
  if (!String(p.name || '').trim() || !(Number(p.price) >= 0) || p.price === '' || p.price == null) return fail('missing')
  return mutate((s) => {
    s.shopProducts ||= []
    let row = p.id && byId(s.shopProducts, p.id)
    if (p.id && !row) return fail('notFound')
    if (!row) {
      let slug = slugify(`${p.model || p.name}-${p.colorName || ''}`)
      if (s.shopProducts.some((x) => x.slug === slug)) slug = `${slug}-${s.nextId}`
      row = { id: nextId(s, 'sp'), slug, sort: 100 + s.shopProducts.length }
      s.shopProducts.push(row)
    }
    const sizes = (p.variants || []).filter((v) => String(v.size || '').trim())
    Object.assign(row, {
      model: String(p.model || '').trim() || row.model || row.slug, category: p.category || 'pants', name: String(p.name).trim(),
      colorName: String(p.colorName || '').trim(), colorHex: p.colorHex || '#D5C7AD',
      descriptionEs: p.descriptionEs || '', descriptionEn: p.descriptionEn || '', features: p.features || { es: [], en: [] },
      price: Number(p.price), promoPrice: p.promoPrice === '' || p.promoPrice == null ? null : Number(p.promoPrice),
      sticker: p.sticker || 'none', photos: [...(p.photos || [])], photosBg: (p.photos || []).map((_, i) => photoBg(p.photosBg?.[i])), takesOrders: Boolean(p.takesOrders), active: p.active !== false,
      audience: ['women', 'men', 'kids', 'all'].includes(p.audience) ? p.audience : row.audience || 'women',
      variants: sizes.map((v) => ({ size: String(v.size).trim(), stock: Math.max(0, Number(v.stock) || 0), price: v.price === '' || v.price == null ? null : Number(v.price) })),
    })
    return { ok: true, id: row.id, slug: row.slug }
  })
}

function setShopProductActive(id, active) {
  return mutate((s) => {
    const row = byId(s.shopProducts || [], id)
    if (!row) return fail('notFound')
    row.active = Boolean(active)
  })
}

/** Demo photos stay in this browser as data URLs (already resized to 1200 px WebP by the panel). */
async function uploadShopPhoto(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return fail('fileType')
  if (file.size > 8 * 1024 * 1024) return fail('fileTooBig')
  const url = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file) })
  return { ok: true, path: url }
}

/** Management: a message answered (or back to new). */
function markContactMessage(id, status) {
  return mutate((s) => {
    const m = byId(s.contactMessages || [], id)
    if (!m || !['new', 'answered'].includes(status)) return fail('notFound')
    m.status = status
    m.answeredAt = status === 'answered' ? now() : null
    return { ok: true }
  })
}

/* ───────── STEP-98: consent forms (same rules as sign_consent() in SQL) ───────── */
const idFiles = new Map()
async function signConsent({ riderId, docId, version, lang, signerName, relation, signature, idFile, idPath, answers }) {
  const doc = consentDocs(state).find((d) => d.id === docId)
  const hash = doc ? await sha256Hex(docText(doc, lang === 'en' ? 'en' : 'es').body) : ''
  return mutate((s) => {
    const rider = byId(s.riders, riderId)
    if (!rider) return fail('notFound')
    if (s.session?.role === 'family' && rider.familyId !== s.session.familyId) return fail('forbidden')
    if (!doc || doc.version !== version) return fail('consentOutdated')
    const name = String(signerName || '').trim().replace(/\s+/g, ' ')
    if (name.length < 5 || !name.includes(' ')) return fail('consentName')
    if (!['self', 'mother', 'father', 'guardian'].includes(relation)) return fail('consentRelation')
    if (doc.scope !== 'family' && relation === 'self' && rider.age != null && rider.age < 18) return fail('consentMinor')
    if (!/^data:image\/png;base64,/.test(signature || '') || signature.length < 400) return fail('consentSignature')
    let path = idPath
    if (!path) {
      if (!idFile) return fail('consentId')
      path = `${rider.familyId}/${Date.now()}-${idFile.name}`
      idFiles.set(path, URL.createObjectURL(idFile))
    }
    const a = answers || {}
    if (docId === 'ficha' && (!a.contact1?.name?.trim() || String(a.contact1?.phone || '').replace(/\D/g, '').length < 8)) return fail('consentContact')
    if (docId === 'imagen' && typeof a.allow !== 'boolean') return fail('consentChoice')
    s.consentSignatures ||= []
    s.consentSignatures.unshift({
      id: nextId(s, 'cs'), familyId: rider.familyId, riderId: doc.scope === 'family' ? null : riderId, documentId: docId, version, lang: lang === 'en' ? 'en' : 'es', textHash: hash,
      signerName: name, signerRelation: relation, signature, idPath: path, answers: a, method: s.session?.role === 'admin' ? 'club' : 'app',
      email: s.session?.role === 'admin' ? 'club@demo' : 'familia@demo', ip: 'demo', userAgent: navigator.userAgent.slice(0, 300), signedAt: now(),
    })
    return { ok: true }
  })
}
/* STEP-103: management edits the documents (each save = a new version) and keeps the club's files. */
function saveConsentDoc(f) {
  return mutate((s) => {
    s.consentDocs = s.consentDocs?.length ? s.consentDocs : structuredClone(allConsentRows(s))
    const title = String(f.titleEs || '').trim(); const body = String(f.bodyEs || '').trim()
    if (title.length < 3 || body.length < 20) return fail('docText')
    let id = f.id || title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
    if (!f.id && s.consentDocs.some((d) => d.id === id)) id += '-' + Date.now().toString(36)
    const prev = s.consentDocs.filter((d) => d.id === id).sort((a, b) => b.version - a.version)[0]
    const scope = ['responsiva', 'ficha', 'imagen'].includes(id) ? 'rider' : f.scope === 'family' ? 'family' : 'rider'
    const required = f.required ?? prev?.required ?? true
    const titleEn = String(f.titleEn || '').trim() || title; const bodyEn = String(f.bodyEn || '').trim() || body
    if (prev && prev.titleEs === title && prev.bodyEs === body && prev.titleEn === titleEn && prev.bodyEn === bodyEn && prev.scope === scope && prev.required === required) return { ok: true, unchanged: true, id }
    s.consentDocs.push({ id, version: (prev?.version || 0) + 1, scope, required, renewMonths: prev?.renewMonths || 0, titleEs: title, bodyEs: body, titleEn, bodyEn, active: prev?.active ?? true, createdAt: now() })
    return { ok: true, id }
  })
}
const setConsentDocActive = (id, on) => mutate((s) => {
  s.consentDocs = s.consentDocs?.length ? s.consentDocs : structuredClone(allConsentRows(s))
  s.consentDocs.forEach((d) => { if (d.id === id) d.active = Boolean(on) })
  return { ok: true }
})
/* STEP-108: management users (demo: the sample managers) */
const DEMO_ADMINS = [{ email: 'mara@hipico.demo', name: 'Mara', addedAt: '2026-09-27T15:00:00Z' }, { email: 'ivana@hipico.demo', name: 'Ivana', addedAt: '2026-09-27T15:00:00Z' }]
const addAdmin = (email, name) => mutate((s) => {
  s.admins ||= structuredClone(DEMO_ADMINS)
  const e = String(email || '').trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return fail('email')
  if (s.admins.some((a) => a.email === e)) return fail('adminExists')
  s.admins.push({ email: e, name: String(name || '').trim() || null, addedAt: now() })
  return { ok: true }
})
const removeAdmin = (email) => mutate((s) => {
  s.admins ||= structuredClone(DEMO_ADMINS)
  if (email === 'mara@hipico.demo') return fail('adminSelf')
  if (s.admins.length <= 1) return fail('adminLast')
  s.admins = s.admins.filter((a) => a.email !== email)
  return { ok: true }
})
export const demoAdmins = (s) => s.admins || DEMO_ADMINS
const clubFiles = new Map()
function uploadClubFile(file, meta) {
  if (!file) return fail('missing')
  if (file.size > 25 * 1024 * 1024) return fail('fileTooBig')
  return mutate((s) => {
    const id = nextId(s, 'cf'); const path = `demo/${id}/${file.name}`
    clubFiles.set(path, URL.createObjectURL(file))
    s.clubFiles ||= []
    s.clubFiles.unshift({ id, ...cleanFileMeta(meta, file.name), path, fileName: file.name, mime: file.type, sizeBytes: file.size, uploadedAt: now(), updatedAt: now() })
    return { ok: true, id }
  })
}
const cleanFileMeta = (m, fallback) => ({
  title: String(m.title || '').trim() || fallback, category: ['contract', 'paper_consent', 'insurance', 'permit', 'rules', 'other'].includes(m.category) ? m.category : 'other',
  familyId: m.familyId || null, horseId: m.horseId || null, docDate: m.docDate || null, expiresOn: m.expiresOn || null, notes: String(m.notes || '').trim() || null,
})
const saveClubFile = (id, meta, file) => mutate((s) => {
  const f = (s.clubFiles || []).find((x) => x.id === id)
  if (!f) return fail('notFound')
  Object.assign(f, cleanFileMeta(meta, f.fileName), { updatedAt: now() })
  if (file) { const path = `demo/${id}/${Date.now()}-${file.name}`; clubFiles.set(path, URL.createObjectURL(file)); Object.assign(f, { path, fileName: file.name, mime: file.type, sizeBytes: file.size }) }
  return { ok: true }
})
const deleteClubFile = (id) => mutate((s) => { s.clubFiles = (s.clubFiles || []).filter((x) => x.id !== id); return { ok: true } })
const clubFileUrl = (f) => ({ ok: true, url: clubFiles.get(f.path) || NO_PREVIEW })
const idPhotoUrl = (path) => ({ ok: true, url: idFiles.get(path) || NO_PREVIEW })
const setConsentsRequired = (on) => mutate((s) => { s.settings = { ...s.settings, consentsRequired: Boolean(on) }; return { ok: true } })

export const actions = {
  addAdmin, removeAdmin, signConsent, idPhotoUrl, setConsentsRequired, saveConsentDoc, setConsentDocActive, uploadClubFile, saveClubFile, deleteClubFile, clubFileUrl,
  login, logout, resetDemo, markContactMessage, placeShopOrder, setShopOrderStatus, saveShopProduct, setShopProductActive, uploadShopPhoto, uploadTeamPhoto: uploadShopPhoto, teamPhotoUrl: horsePhotoUrl, loadFreCatalog, saveFreSettings, setFreHidden, setFreAudience, syncFre, sendWishlist, setWishlistStatus, convertWishlist, refreshData: () => { publish(view()); return { ok: true } }, bookClass, cancelBooking, markAttendance, choosePlan, changePlan,
  requestBoardingPayment, markPaid, registerCamp, bookRental, availableRentals, assignClassHorse,
  createFamily, saveFamily, setFamilyActive, deleteFamily,
  selfSignup: () => fail('notFound'),
  setPassword, resume: liveOnly, signInPassword: liveOnly,
  uploadReceipt, reviewReceipt, receiptUrl, saveSettings, bookSingleClass, addPack, saveClassPrices, payAtClub, saidPaidAtClub, simulateCardPayment,
  saveHorseCare, addHealth, updateHealth, deleteHealth,
  sellHorse, uploadHorsePhoto, removeHorsePhoto, addOwnHorsePhoto, setHorsePhotoHidden, horsePhotoUrl, saveEmployee, paySalary, saveExpense, deleteExpense, saveCategory, saveModules, savePromoteDemo,
  saveSlot, saveInstructor, updateHorses, saveHorse, cancelClassDate, reopenClassDate, markClassAttended,
  createClasses, editClass, cancelClassRange, copyWeek, saveClosedWeekdays, saveReminderSettings, addClosedDates, deleteClosedDate,
}
