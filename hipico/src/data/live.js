// Live mode: Supabase. Reads go through Row Level Security (each family sees only its own rows);
// every change goes through a database function in supabase/schema.sql, which enforces the rules.
import { applyPrices } from './prices.js'
import { todayKey, addDays } from '../lib/time.js'

const URL = __SUPABASE_URL__
const KEY = __SUPABASE_KEY__
export const LIVE_CONFIGURED = Boolean(URL && KEY)

let sb = null
let publish = () => {}
let loading = null
let lastLoad = 0
let lastRiders = []
let lastClosedWeekdays = [1]
let lastRole = null
let viaLink = false
// "Salir" on a family's phone keeps the account on this device, so coming back is one tap ("Continuar como…").
const PAUSED_KEY = 'hipico.paused'
const readPaused = () => { try { return localStorage.getItem(PAUSED_KEY) } catch { return null } }
const setPaused = (email) => { try { if (email) localStorage.setItem(PAUSED_KEY, email); else localStorage.removeItem(PAUSED_KEY) } catch { /* ignore */ } }
const getRiders = () => lastRiders

const empty = {
  mode: 'live', session: null, instructors: [], horses: [], families: [], riders: [], slots: [], plans: [],
  bookings: [], payments: [], events: [], campRegistrations: [], rentals: [], slotCounts: {}, campCounts: {}, classPacks: [],
}

// snake_case → camelCase, one level deep (jsonb `meta` is already camelCase).
const camel = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]))
const rows = (res) => {
  if (res.error) throw res.error
  return (res.data || []).map(camel)
}

export async function activate(setState) {
  publish = setState
  if (!sb) {
    publish({ ...empty, status: 'loading' })
    // Signed in by tapping the email link (the session arrives in the address): used for the password nudge.
    viaLink = /access_token=|token_hash=/.test(window.location.hash + window.location.search)
    const { createClient } = await import('@supabase/supabase-js')
    sb = createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } })
    sb.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') keepStorage()
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') setTimeout(() => refresh(), 0)
    })
    // Pick up changes made on other devices when the app comes back to the foreground.
    const onFocus = () => { if (document.visibilityState === 'visible' && Date.now() - lastLoad > 15000) refresh() }
    document.addEventListener('visibilitychange', onFocus)
    window.addEventListener('focus', onFocus)
  }
  await refresh()
}

// Ask the browser not to clear saved data, so the sign-in lasts on this device.
function keepStorage() {
  try { navigator.storage?.persist?.().catch(() => {}) } catch { /* ignore */ }
}

// Whether the sign-in screen leads with the demo (Ajustes → "Mostrar la demo primero al entrar"); on when unknown.
async function readPromoteDemo() {
  try { const res = await sb.rpc('promote_demo'); return res.error ? true : res.data !== false } catch { return true }
}

export function refresh() {
  loading ||= load().finally(() => { loading = null })
  return loading
}

let appImages = null
async function load() {
  try {
    const { data: { session } } = await sb.auth.getSession()
    if (!session) return publish({ ...empty, status: 'signedOut', promoteDemo: await readPromoteDemo() })
    const paused = readPaused()
    if (paused && paused === session.user?.email) return publish({ ...empty, status: 'paused', email: paused })
    if (paused) setPaused(null)
    const who = await sb.rpc('whoami')
    if (who.error) throw who.error
    const email = who.data.email
    if (!who.data.is_admin && !who.data.family_id) {
      // Deactivated family → blocked. Unknown email → short sign-up form (never a duplicate).
      const status = who.data.family_deleted ? 'deleted' : who.data.family_inactive ? 'inactive' : 'signup'
      return publish({ ...empty, status, email })
    }

    if (!appImages) {
      const result = await sb.from('club_app_photos').select('path,image')
      if (!result.error) appImages = new Map(result.data.map(({ path, image }) => [path, image]))
    }
    const today = todayKey()
    const from = addDays(today, -62)
    const to = addDays(today, 62)
    const [prices, instructors, horses, families, riders, slots, plans, bookings, payments, events, campRegistrations, rentals, counts, camp, settings, cancellations, planChanges] =
      await Promise.all([
        sb.from('prices').select('key, amount'),
        who.data.is_admin ? sb.from('instructors').select('*') : sb.rpc('family_team'),
        sb.from('horses').select('*').order('name'),
        sb.from('families').select('*').order('name'),
        sb.from('riders').select('*').order('name'),
        sb.from('slots').select('*').order('time'),
        sb.from('plans').select('*'),
        sb.from('bookings').select('*').gte('date', from).lte('date', to),
        sb.from('payments').select('*').order('created_at'),
        sb.from('events').select('*').eq('active', true).order('start_date'),
        sb.from('camp_registrations').select('*'),
        sb.from('rentals').select('*').gte('date', from),
        sb.rpc('slot_counts', { p_from: from, p_to: to }),
        sb.rpc('camp_counts'),
        sb.from('club_settings').select('*').maybeSingle(),
        sb.from('slot_cancellations').select('*').gte('date', from),
        sb.from('plan_changes').select('*').order('created_at', { ascending: false }),
      ])
    // A price the club hasn't set (e.g. the pensión) is 0 in the live app: nothing is charged or projected and the price line hides.
    applyPrices({ boarding_monthly: 0, ...Object.fromEntries(rows(prices).map((p) => [p.key, p.amount])) })
    const riderRows = rows(riders)
    // Owner's panel (management only; before the database update these tables don't exist yet).
    const owner = who.data.is_admin
      ? await Promise.all(['employees', 'salary_payments', 'expenses', 'expense_categories', 'horse_sales', 'payment_reminders', 'contact_messages'].map((tbl) => sb.from(tbl).select('*')))
      : []
    // Horse care and health: management sees all; a family only its own boarded horses (row-level security).
    const [care, health, closed] = await Promise.all([
      sb.from('horse_care').select('*'), sb.from('horse_health').select('*'), sb.from('closed_dates').select('*').order('starts_on'),
    ])
    const ownerRows = (i) => (owner[i] && !owner[i].error ? rows(owner[i]) : [])
    const shop = await loadShop(who.data.is_admin)
    const packs = await sb.from('class_packs').select('*').order('expires_on') // packages (STEP-83J); before the update the table doesn't exist
    // STEP-98: consent documents and signatures (RLS: a family sees only its own; before the update the tables don't exist).
    const [cDocs, cSigs, cFiles] = await Promise.all([sb.from('consent_documents').select('*'), sb.from('consent_signatures').select('*').order('signed_at', { ascending: false }),
      who.data.is_admin ? sb.from('club_files').select('*').order('uploaded_at', { ascending: false }) : Promise.resolve({ data: [] })])
    const admins = who.data.is_admin ? await sb.rpc('list_admins') : { data: [] } // STEP-108
    lastRiders = riderRows
    lastClosedWeekdays = settings.data?.closed_weekdays ?? [1]
    lastLoad = Date.now()
    lastRole = who.data.is_admin ? 'admin' : 'family'
    publish({
      ...empty,
      status: 'ready',
      loadedAt: lastLoad,
      classPacks: packs.error ? [] : rows(packs),
      consentDocs: cDocs.error ? [] : rows(cDocs),
      consentSignatures: cSigs.error ? [] : rows(cSigs),
      clubFiles: cFiles.error ? [] : rows(cFiles),
      admins: admins.error ? [] : rows(admins),
      email,
      hasPassword: Boolean(session.user?.user_metadata?.has_password),
      viaLink,
      session: { role: who.data.is_admin ? 'admin' : 'family', familyId: who.data.family_id, email },
      instructors: rows(instructors),
      horses: rows(horses),
      families: rows(families),
      riders: riderRows,
      slots: rows(slots),
      plans: rows(plans),
      bookings: rows(bookings),
      payments: rows(payments),
      events: rows(events),
      campRegistrations: rows(campRegistrations),
      rentals: rows(rentals),
      slotCounts: Object.fromEntries(rows(counts).map((c) => [`${c.slotId}|${c.date}`, c.taken])),
      campCounts: Object.fromEntries(rows(camp).map((c) => [c.eventId, c.taken])),
      // Bank details for transfers (missing before the database update → placeholders).
      settings: settings.data ? camel(settings.data) : {},
      cancellations: cancellations.error ? [] : rows(cancellations),
      employees: ownerRows(0),
      salaryPayments: ownerRows(1),
      expenses: ownerRows(2),
      expenseCategories: ownerRows(3).sort((a, b) => a.name.localeCompare(b.name)),
      horseSales: ownerRows(4),
      paymentReminders: ownerRows(5),
      contactMessages: ownerRows(6),
      ...shop,
      horseCare: care.error ? [] : rows(care),
      horseHealth: health.error ? [] : rows(health),
      planChanges: planChanges.error ? [] : rows(planChanges),
      closedDates: closed.error ? [] : rows(closed),
    })
  } catch (err) {
    console.error('[hipico] load failed', err)
    publish({ ...empty, status: 'error' })
  }
}

/** The shop: management reads the tables (every product, exact stock); a family the public catalog and its own orders. */
async function loadShop(admin) {
  try {
    const [orders, lists] = await Promise.all([
      sb.from('shop_orders').select('*').order('created_at', { ascending: false }),
      sb.from('shop_wishlists').select('*').order('created_at', { ascending: false }),
    ])
    const shopWishlists = lists.error ? [] : rows(lists)
    if (admin) {
      const [prods, vars] = await Promise.all([sb.from('shop_products').select('*').order('sort'), sb.from('shop_variants').select('*').order('sort')])
      const variants = rows(vars)
      return {
        shopProducts: rows(prods).map((p) => ({ ...p, variants: variants.filter((v) => v.productId === p.id).map(({ size, stock, price }) => ({ size, stock, price })) })),
        shopOrders: orders.error ? [] : rows(orders),
        shopWishlists,
      }
    }
    const cat = await sb.rpc('public_shop')
    return { shopProducts: cat.error ? [] : cat.data?.products || [], shopOrders: orders.error ? [] : rows(orders), shopWishlists }
  } catch (err) {
    console.error('[hipico] shop not loaded', err)
    return { shopProducts: [], shopOrders: [], shopWishlists: [] }
  }
}

/** Call a database function, then reload so every screen shows the new state. */
async function call(fn, args) {
  try {
    const { data, error } = await sb.rpc(fn, args)
    if (error && /consentsMissing/.test(error.message || '')) { await refresh(); return { ok: false, code: 'consentsMissing' } }
    if (error) throw error
    await refresh()
    return data?.ok ? { ...data, ok: true } : { ok: false, code: data?.code || 'network' }
  } catch (err) {
    console.error(`[hipico] ${fn} failed`, err)
    return { ok: false, code: 'network' }
  }
}

/** Supabase auth errors → the app's message codes (errors.* in the dictionaries). */
function authCode(error) {
  const code = error?.code || ''
  const msg = (error?.message || '').toLowerCase()
  if (error?.status === 429 || code.includes('rate_limit') || msg.includes('rate limit') || msg.includes('seconds')) return 'tooMany'
  if (code === 'otp_expired' || msg.includes('expired')) return 'codeExpired'
  if (code === 'email_address_invalid' || code === 'validation_failed' || msg.includes('invalid email')) return 'badEmail'
  if (code === 'otp_disabled' || code === 'signup_disabled') return 'signupClosed'
  if (msg.includes('token') || msg.includes('otp') || code.includes('invalid')) return 'badCode'
  if (msg.includes('fetch') || msg.includes('network')) return 'network'
  return 'authFailed'
}

async function sendLink(email) {
  try {
    const { error } = await sb.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/app`, shouldCreateUser: true },
    })
    if (error) { console.error(error); return { ok: false, code: authCode(error) } }
    return { ok: true }
  } catch (err) {
    console.error(err)
    return { ok: false, code: 'network' }
  }
}
async function verifyCode(email, token) {
  try {
    const { error } = await sb.auth.verifyOtp({ email: email.trim().toLowerCase(), token: token.trim(), type: 'email' })
    if (error) { console.error(error); return { ok: false, code: authCode(error) === 'codeExpired' ? 'codeExpired' : authCode(error) === 'tooMany' ? 'tooMany' : 'badCode' } }
    setPaused(null)
    await refresh()
    return { ok: true }
  } catch (err) {
    console.error(err)
    return { ok: false, code: 'network' }
  }
}
async function logout({ full = false } = {}) {
  appImages = null
  const { data: { session } } = await sb.auth.getSession()
  if (!full && session && lastRole === 'family') {
    setPaused(session.user.email)
    publish({ ...empty, status: 'paused', email: session.user.email })
    return { ok: true }
  }
  setPaused(null)
  await sb.auth.signOut({ scope: 'local' }) // this device only; other phones stay signed in
  publish({ ...empty, status: 'signedOut' })
  return { ok: true }
}
async function resume() {
  setPaused(null)
  await refresh()
  return { ok: true }
}
async function signInPassword(email, password) {
  try {
    const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
    if (error) {
      console.error(error)
      const code = authCode(error)
      return { ok: false, code: code === 'tooMany' || code === 'network' ? code : 'badPassword' }
    }
    setPaused(null)
    await refresh()
    return { ok: true }
  } catch (err) {
    console.error(err)
    return { ok: false, code: 'network' }
  }
}
async function setPassword(password) {
  if (!password || password.length < 8) return { ok: false, code: 'shortPassword' }
  try {
    const { error } = await sb.auth.updateUser({ password, data: { has_password: true } })
    if (error) {
      console.error(error)
      if (error.code === 'same_password') return { ok: true }
      if (error.code === 'weak_password') return { ok: false, code: 'weakPassword' }
      if (error.code === 'reauthentication_needed') return { ok: false, code: 'reauthNeeded' }
      return { ok: false, code: authCode(error) === 'network' ? 'network' : 'authFailed' }
    }
    await refresh()
    return { ok: true }
  } catch (err) {
    console.error(err)
    return { ok: false, code: 'network' }
  }
}

/** Call a function without reloading (used when several changes are saved together). */
async function rpcOnly(fn, args) {
  const { data, error } = await sb.rpc(fn, args)
  if (error) { console.error(`[hipico] ${fn} failed`, error); return { ok: false, code: 'network' } }
  return data?.ok ? { ...data, ok: true } : { ok: false, code: data?.code || 'network' }
}

const familyPayload = (p) => ({
  name: p.name || '', contact: p.contact || '', email: p.email || '', phone: p.phone || '',
  plan: p.plan ? Number(p.plan) : null, start: p.start || null,
  riders: (p.riders || []).filter((r) => r.name?.trim()).map((r) => ({
    name: r.name.trim(), level: r.level, age: r.age ? Number(r.age) : null, plan: r.plan ? Number(r.plan) : null,
  })),
})

const createFamily = (p) => call('admin_create_family', { p: familyPayload(p) })
const selfSignup = (p) => call('self_signup', { p: familyPayload(p) })

async function saveFamily({ familyId, fields, riders = [] }) {
  try {
    const email = (fields.email || '').trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !fields.contact?.trim()) return { ok: false, code: 'missing' }
    const { error } = await sb.from('families').update({
      name: fields.name?.trim(), contact: fields.contact.trim(), email, phone: fields.phone?.trim() || null,
    }).eq('id', familyId)
    if (error) return { ok: false, code: error.code === '23505' ? 'emailExists' : 'network' }
    const current = getRiders()
    for (const r of riders) {
      if (!r.name?.trim() || !r.level) return { ok: false, code: 'missing' }
      let id = r.id
      const row = { name: r.name.trim(), level: r.level, age: r.age ? Number(r.age) : null, active: r.active !== false }
      if (id) {
        const res = await sb.from('riders').update(row).eq('id', id)
        if (res.error) return { ok: false, code: 'network' }
      } else {
        const res = await sb.from('riders').insert({ ...row, family_id: familyId }).select('id').single()
        if (res.error) return { ok: false, code: 'network' }
        id = res.data.id
      }
      // Only a plan or a start date that actually changed is assigned again (each rider has their own date).
      const prev = current.find((x) => x.id === id)
      const after = Number(r.planClasses) || null
      const startChanged = Boolean(after && r.planStart && r.planStart !== prev?.planStart)
      if ((prev?.planClasses || null) !== after || startChanged) {
        const res = await rpcOnly('admin_set_plan', { p_rider: id, p_classes: after, p_start: r.planStart || null })
        if (!res.ok) { await refresh(); return res }
      }
    }
    await refresh()
    return { ok: true }
  } catch (err) {
    console.error('[hipico] saveFamily failed', err)
    return { ok: false, code: 'network' }
  }
}

// Deleting frees the family's places: its classes from now on are cancelled and go back to the plans.
const deleteFamily = (familyId) => call('admin_delete_family', { p_family: familyId })

async function setFamilyActive(familyId, active) {
  const { error } = await sb.from('families').update({ active, deactivated_at: active ? null : new Date().toISOString() }).eq('id', familyId)
  if (error) return { ok: false, code: 'network' }
  await refresh()
  return { ok: true }
}

/* ───────── Schedule (management) ───────── */
const SLOT_COLS = { weekday: 'weekday', time: 'time', duration: 'duration', discipline: 'discipline', level: 'level', instructorId: 'instructor_id', arena: 'arena', capacity: 'capacity', active: 'active' }
async function upsertRow(table, id, row) {
  const res = id ? await sb.from(table).update(row).eq('id', id) : await sb.from(table).insert(row).select('id')
  if (res.error) { console.error(`[hipico] ${table} save failed`, res.error); return { ok: false, code: 'missing' } }
  await refresh()
  return { ok: true, id: id || res.data?.[0]?.id }
}
const saveSlot = (slot) => upsertRow('slots', slot.id,
  Object.fromEntries(Object.entries(SLOT_COLS).filter(([k]) => slot[k] !== undefined).map(([k, col]) => [col, ['weekday', 'duration', 'capacity'].includes(k) ? Number(slot[k]) : slot[k]])))
const saveInstructor = (i) => upsertRow('instructors', i.id, { name: i.name?.trim(), specialty: i.specialty || null,
  employee_id: i.employeeId || null, phone: i.phone || null, email: i.email || null, notes: i.notes || null,
  active: i.active !== false, role: i.role, title_es: i.titleEs || null, title_en: i.titleEn || null,
  bio_es: i.bioEs || null, bio_en: i.bioEn || null, disciplines: i.disciplines, years: numOrNull(i.years),
  photo: i.photo, photo_riding: i.photoRiding, photos_bg: i.photosBg, public: i.public,
})
const numOrNull = (v) => (v === '' || v == null ? null : Math.round(Number(v)))
async function updateHorses(ids, { tag, groomId }) {
  if (tag) return call('tag_horses', { ids, tag })
  let updates = sb.from('horses').update({ groom_id: groomId, groom_note: null }).in('id', ids)
  if (groomId) updates = updates.or('groom_id.is.null,groom_id.neq.' + groomId)
  const { error } = await updates
  if (error) return { ok: false, code: 'network' }
  await refresh()
  return { ok: true }
}
const saveHorse = (h) => {
  const status = h.status || (h.type === 'boarded' ? 'boarded' : 'school')
  return upsertRow('horses', h.id, {
    name: h.name?.trim(), status, type: status === 'boarded' ? 'boarded' : 'school',
    active: status === 'retired' ? false : h.active !== false,
    no_rent: !!h.noRent, favorite_instructor: h.favoriteInstructor || null, tags: h.tags || [], groom_id: h.groomId || null, groom_note: h.groomNote || null, rent_terms: h.rentTerms || null,
    owner_family_id: status === 'boarded' || h.tags?.includes('privado') ? h.ownerFamilyId || null : null,
    sale_price: numOrNull(h.salePrice), age: numOrNull(h.age), breed: h.breed?.trim() || null, level: h.level || null,
    public: h.public, bio_es: h.bioEs || null, bio_en: h.bioEn || null,
    description: h.description?.trim() || null,
    birth_year: numOrNull(h.birthYear), sex: h.sex || null, coat: h.coat?.trim() || null, height_cm: numOrNull(h.heightCm), weight_kg: numOrNull(h.weightKg),
  })
}
async function saveHorseCare({ horseId, feed = [], feedTimes, rationsPerDay, supplements, notes }) {
  const row = {
    feed: feed.filter((f) => f.type?.trim()).map((f) => ({ type: f.type.trim(), kg: Number(f.kg) || 0 })),
    feed_times: feedTimes || null, rations_per_day: numOrNull(rationsPerDay), supplements: supplements?.trim() || null, notes: notes?.trim() || null,
  }
  const exists = (await sb.from('horse_care').select('horse_id').eq('horse_id', horseId).maybeSingle()).data
  const res = exists ? await sb.from('horse_care').update(row).eq('horse_id', horseId) : await sb.from('horse_care').insert({ horse_id: horseId, ...row })
  if (res.error) { console.error('[hipico] care save failed', res.error); return { ok: false, code: 'network' } }
  await refresh()
  return { ok: true }
}
const addHealth = ({ horseId, kind, doneOn, nextDue, note }) =>
  upsertRow('horse_health', null, { horse_id: horseId, kind, done_on: doneOn, next_due: nextDue || null, note: note?.trim() || null })
const updateHealth = ({ id, doneOn, nextDue, note }) =>
  upsertRow('horse_health', id, { done_on: doneOn, next_due: nextDue || null, note: note?.trim() || null })
async function deleteHealth(id) {
  const res = await sb.from('horse_health').delete().eq('id', id)
  if (res.error) return { ok: false, code: 'network' }
  await refresh()
  return { ok: true }
}

/* ───────── Owner's panel ───────── */
const sellHorse = ({ horseId, price, buyer, date }) => call('sell_horse', { p_horse: horseId, p_price: numOrNull(price), p_buyer: buyer || null, p_date: date || null })
const PHOTO_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
async function uploadHorsePhoto(horseId, file) {
  if (!PHOTO_EXT[file.type]) return { ok: false, code: 'fileType' }
  if (file.size > 8 * 1024 * 1024) return { ok: false, code: 'fileTooBig' }
  const path = `${horseId}/${Date.now()}.${PHOTO_EXT[file.type]}`
  const up = await sb.storage.from('horse-photos').upload(path, file, { contentType: file.type, upsert: false })
  if (up.error) { console.error('[hipico] photo upload failed', up.error); return { ok: false, code: 'uploadFailed' } }
  const { data } = await sb.from('horses').select('photos').eq('id', horseId).maybeSingle()
  return upsertRow('horses', horseId, { photos: [...(data?.photos || []), path].slice(0, 12) })
}
// A family's photo of its own horse: stored under the horse's folder (row-level security checks the owner), then listed.
async function addOwnHorsePhoto(horseId, file) {
  if (!PHOTO_EXT[file.type]) return { ok: false, code: 'fileType' }
  if (file.size > 8 * 1024 * 1024) return { ok: false, code: 'fileTooBig' }
  const path = `${horseId}/family-${Date.now()}.${PHOTO_EXT[file.type]}`
  const up = await sb.storage.from('horse-photos').upload(path, file, { contentType: file.type, upsert: false })
  if (up.error) { console.error('[hipico] photo upload failed', up.error); return { ok: false, code: 'uploadFailed' } }
  return call('add_horse_photo', { p_horse: horseId, p_path: path })
}
async function setHorsePhotoHidden(horseId, path, hidden) {
  const { data } = await sb.from('horses').select('hidden_photos').eq('id', horseId).maybeSingle()
  const rest = (data?.hidden_photos || []).filter((p) => p !== path)
  return upsertRow('horses', horseId, { hidden_photos: hidden ? [...rest, path] : rest })
}
async function removeHorsePhoto(horseId, path) {
  await sb.storage.from('horse-photos').remove([path])
  const { data } = await sb.from('horses').select('photos, hidden_photos').eq('id', horseId).maybeSingle()
  return upsertRow('horses', horseId, { photos: (data?.photos || []).filter((p) => p !== path), hidden_photos: (data?.hidden_photos || []).filter((p) => p !== path) })
}
const teamPhotoUrl = (path) => sb.storage.from('team-photos').getPublicUrl(path).data.publicUrl
const horsePhotoUrl = (path) => path.startsWith('/') ? (appImages?.get(path) || path) : sb.storage.from('horse-photos').getPublicUrl(path).data.publicUrl
const saveEmployee = (e) => {
  if (!e.name?.trim() || !(Number(e.salary) >= 0) || !e.nextPayDate) return Promise.resolve({ ok: false, code: 'missing' })
  return upsertRow('employees', e.id, {
    name: e.name.trim(), role: e.role || 'other', salary: numOrNull(e.salary), frequency: e.frequency,
    next_pay_date: e.nextPayDate, working_days: e.workingDays?.trim() || null, active: e.active !== false,
  })
}
const paySalary = ({ employeeId, amount, method, date }) => call('pay_salary', { p_employee: employeeId, p_amount: numOrNull(amount), p_method: method, p_date: date || null })
const saveExpense = (x) => {
  if (!(Number(x.amount) > 0) || !x.spentOn) return Promise.resolve({ ok: false, code: 'missing' })
  return upsertRow('expenses', x.id, { spent_on: x.spentOn, category_id: x.categoryId || null, amount: numOrNull(x.amount), note: x.note?.trim() || null })
}
async function deleteExpense(id) {
  const res = await sb.from('expenses').delete().eq('id', id)
  if (res.error) return { ok: false, code: 'network' }
  await refresh()
  return { ok: true }
}
const saveCategory = (c) => (c.name?.trim() ? upsertRow('expense_categories', c.id, { name: c.name.trim(), active: c.active !== false }) : Promise.resolve({ ok: false, code: 'missing' }))
async function saveModules(m) {
  const res = await sb.from('club_settings').update({ rent_all: m.rentAll !== false, module_payroll: Boolean(m.modulePayroll), module_profit: Boolean(m.moduleProfit), module_sales: Boolean(m.moduleSales), module_shop: m.moduleShop !== false }).eq('id', 1)
  if (res.error) { console.error('[hipico] settings save failed', res.error); return { ok: false, code: 'network' } }
  await refresh()
  return { ok: true }
}
async function savePromoteDemo(on) {
  const res = await sb.from('club_settings').update({ promote_demo: Boolean(on) }).eq('id', 1)
  if (res.error) { console.error('[hipico] settings save failed', res.error); return { ok: false, code: 'network' } }
  await refresh()
  return { ok: true }
}
// Tienda
async function placeShopOrder({ items, lang }) {
  try {
    const { data, error } = await sb.rpc('shop_order', { p: { items, lang } })
    if (error) throw error
    await refresh()
    return data?.ok ? { ...data, ok: true } : { ok: false, code: data?.code || 'network', line: data?.line }
  } catch (err) {
    console.error('[hipico] shop_order failed', err)
    return { ok: false, code: 'network' }
  }
}
const setShopOrderStatus = (id, status) => call('admin_shop_set_status', { p_order: id, p_status: status })
const saveShopProduct = (p) => call('admin_shop_save_product', { p })
async function setShopProductActive(id, active) {
  const res = await sb.from('shop_products').update({ active: Boolean(active) }).eq('id', id)
  if (res.error) { console.error('[hipico] product save failed', res.error); return { ok: false, code: 'network' } }
  await refresh()
  return { ok: true }
}
const uploadTeamPhoto = (file) => uploadPublicPhoto(file, 'team-photos')
const uploadShopPhoto = (file) => uploadPublicPhoto(file, 'shop-photos')
async function uploadPublicPhoto(file, bucket) {
  if (!PHOTO_EXT[file.type]) return { ok: false, code: 'fileType' }
  if (file.size > 8 * 1024 * 1024) return { ok: false, code: 'fileTooBig' }
  const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${PHOTO_EXT[file.type]}`
  const up = await sb.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false })
  if (up.error) { console.error('[hipico] photo upload failed', up.error); return { ok: false, code: 'uploadFailed' } }
  return { ok: true, path }
}
// FreeRide's catalog (the copy api/fre-sync.js keeps): management reads every row, hides some, sets the prices.
const FRE_COLS = 'handle, title, type, category, mapped, kids, audience, audience_override, colors, sizes, price_usd, compare_usd, images, url, position, hidden, active, updated_at'
async function loadFreCatalog() {
  try {
    const all = []
    for (let from = 0; from < 20000; from += 1000) {
      const { data, error } = await sb.from('fre_catalog').select(FRE_COLS).eq('active', true).order('position').range(from, from + 999)
      if (error) throw error
      all.push(...rows({ data }))
      if (data.length < 1000) break
    }
    return { ok: true, rows: all }
  } catch (err) {
    console.error('[hipico] FreeRide catalog not loaded', err)
    return { ok: false, code: 'network', rows: [] }
  }
}
async function saveFreSettings({ factor, discount, hiddenTypes }) {
  const patch = {}
  if (factor !== undefined) { if (!(Number(factor) > 0)) return { ok: false, code: 'missing' }; patch.fre_mxn_factor = Number(factor) }
  if (discount !== undefined) { if (!(Number(discount) >= 0 && Number(discount) < 100)) return { ok: false, code: 'missing' }; patch.fre_discount = Number(discount) }
  if (hiddenTypes !== undefined) patch.fre_hidden_types = [...new Set(hiddenTypes)]
  const res = await sb.from('club_settings').update(patch).eq('id', 1)
  if (res.error) { console.error('[hipico] settings save failed', res.error); return { ok: false, code: 'network' } }
  await refresh()
  return { ok: true }
}
async function setFreHidden(handle, hidden) {
  const res = await sb.from('fre_catalog').update({ hidden: Boolean(hidden) }).eq('handle', handle)
  if (res.error) { console.error('[hipico] FreeRide product save failed', res.error); return { ok: false, code: 'network' } }
  return { ok: true }
}
/** Who a FreeRide product is for, corrected by management (the daily copy keeps it); the computed one clears it. */
async function setFreAudience(handle, audience, computed) {
  const res = await sb.from('fre_catalog').update({ audience_override: audience && audience !== computed ? audience : null }).eq('handle', handle)
  if (res.error) { console.error('[hipico] FreeRide product save failed', res.error); return { ok: false, code: 'network' } }
  return { ok: true }
}
/** "Actualizar catálogo": the server copies FreeRide's catalog now (it checks the session belongs to management). */
async function syncFre() {
  try {
    const { data } = await sb.auth.getSession()
    const res = await fetch('/api/fre-sync', { method: 'POST', headers: { Authorization: `Bearer ${data?.session?.access_token || ''}` } })
    const body = await res.json().catch(() => null)
    await refresh()
    if (body?.ok) return { ok: true, count: body.count, unmapped: body.unmapped }
    return { ok: false, code: body?.code === 'freDown' ? 'freDown' : 'network' }
  } catch (err) {
    console.error('[hipico] FreeRide sync failed', err)
    return { ok: false, code: 'network' }
  }
}
// Wish lists: the family sends one (as itself), management answers, closes or turns it into an order.
async function sendWishlist({ items, note, lang }) {
  try {
    const { data, error } = await sb.rpc('send_wishlist', { p: { items, note, lang } })
    if (error) throw error
    await refresh()
    return data?.ok ? { ...data, ok: true } : { ok: false, code: data?.code || 'network', line: data?.line }
  } catch (err) {
    console.error('[hipico] send_wishlist failed', err)
    return { ok: false, code: 'network' }
  }
}
const setWishlistStatus = (id, status) => call('admin_wishlist_status', { p_list: id, p_status: status })
const convertWishlist = (id, p) => call('admin_wishlist_convert', { p_list: id, p })
const bookSingleClass = ({ riderId, slotId, date, kind }) => call('book_single_class', { p_rider: riderId, p_slot: slotId, p_date: date, p_kind: kind })
const addPack = ({ familyId, classes }) => call('admin_add_pack', { p_family: familyId, p_classes: classes })
async function saveClassPrices(prices) {
  const rowsToSave = []
  for (const k of ['trial', 'single', 'extra']) {
    const n = Number(prices[k])
    if (!Number.isFinite(n) || n < 0) return { ok: false, code: 'missing' }
    rowsToSave.push({ key: `class_${k}`, amount: Math.round(n) })
  }
  // The rows exist since the database update that added them.
  for (const row of rowsToSave) {
    const res = await sb.from('prices').update({ amount: row.amount }).eq('key', row.key)
    if (res.error) { console.error('[hipico] prices save failed', res.error); return { ok: false, code: 'network' } }
  }
  await refresh()
  return { ok: true }
}
const cancelClassDate = (slotId, date, reason) => call('cancel_class_date', { p_slot: slotId, p_date: date, p_reason: reason || null })
const reopenClassDate = (slotId, date) => call('reopen_class_date', { p_slot: slotId, p_date: date })

/* ───────── Schedule in bulk ───────── */
async function createClasses({ weekdays = [], times = [], duration, discipline, level, instructorId, arena, capacity, startsOn, endsOn }) {
  const closed = lastClosedWeekdays
  const days = [...new Set(weekdays.map(Number))].filter((d) => d >= 0 && d <= 6 && !closed.includes(d))
  const hours = [...new Set(times)].filter((x) => /^[0-2]\d:[0-5]\d$/.test(x || ''))
  if (!days.length || !hours.length || !instructorId || !startsOn || (endsOn && endsOn < startsOn)) return { ok: false, code: 'missing' }
  const rowsIn = days.flatMap((weekday) => hours.map((time) => ({
    weekday, time, duration: Number(duration) || 60, discipline, level, instructor_id: instructorId, arena,
    capacity: Number(capacity), active: true, starts_on: startsOn, ends_on: endsOn || null,
  })))
  const res = await sb.from('slots').insert(rowsIn)
  if (res.error) { console.error('[hipico] slots save failed', res.error); return { ok: false, code: 'missing' } }
  await refresh()
  return { ok: true, count: rowsIn.length }
}
const editClass = ({ slotId, date, scope, fields = {} }) => call('edit_class', { p_slot: slotId, p_date: date || null, p_scope: scope, p_fields: fields })
const cancelClassRange = ({ from, to, reason }) => call('cancel_class_range', { p_from: from, p_to: to, p_reason: reason || null })
const copyWeek = ({ week, from, to }) => call('copy_week', { p_week: week, p_from: from, p_to: to })
const addClosedDates = ({ from, to, note }) => call('add_closed_dates', { p_from: from, p_to: to, p_note: note || null })
async function saveReminderSettings({ remindersOn, boardingDueDay, reminderNote }) {
  const day = Math.round(Number(boardingDueDay))
  if (!(day >= 1 && day <= 28)) return { ok: false, code: 'missing' }
  const res = await sb.from('club_settings').update({ reminders_on: Boolean(remindersOn), boarding_due_day: day, reminder_note: reminderNote?.trim() || null }).eq('id', 1)
  if (res.error) { console.error('[hipico] settings save failed', res.error); return { ok: false, code: 'network' } }
  await refresh()
  return { ok: true }
}
// Closing a weekday cancels the classes already booked on it, as closed dates do.
const saveClosedWeekdays = (weekdays) => call('set_closed_weekdays', { p_days: [...new Set(weekdays.map(Number))].sort() })
async function deleteClosedDate(id) {
  const res = await sb.from('closed_dates').delete().eq('id', id)
  if (res.error) return { ok: false, code: 'network' }
  await refresh()
  return { ok: true }
}
const markClassAttended = (slotId, date) => call('mark_class_attended', { p_slot: slotId, p_date: date })

/* ───────── Transfer receipts (private bucket: <family>/<payment>/<file>) ───────── */
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/heif': 'heif', 'application/pdf': 'pdf' }
const typeOf = (file) => file.type || ({ heic: 'image/heic', heif: 'image/heif', pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' })[file.name.split('.').pop().toLowerCase()] || ''

async function uploadReceipt(paymentId, file) {
  const type = typeOf(file)
  if (!file || !EXT[type]) return { ok: false, code: 'fileType' }
  if (file.size > 10 * 1024 * 1024) return { ok: false, code: 'fileTooBig' }
  const payment = (await sb.from('payments').select('id, family_id').eq('id', paymentId).maybeSingle()).data
  if (!payment) return { ok: false, code: 'notFound' }
  const path = `${payment.family_id}/${payment.id}/${Date.now()}.${EXT[type]}`
  const up = await sb.storage.from('receipts').upload(path, file, { contentType: type, upsert: false })
  if (up.error) { console.error('[hipico] upload failed', up.error); return { ok: false, code: 'uploadFailed' } }
  return call('submit_receipt', { p_payment: paymentId, p_path: path })
}

const reviewReceipt = (paymentId, approve, note) =>
  call('review_receipt', { p_payment: paymentId, p_approve: approve, p_note: note || null })

async function receiptUrl(payment) {
  if (!payment.receiptPath) return { ok: false, code: 'notFound' }
  const { data, error } = await sb.storage.from('receipts').createSignedUrl(payment.receiptPath, 600)
  if (error) return { ok: false, code: 'network' }
  const ext = payment.receiptPath.split('.').pop().toLowerCase()
  const type = Object.keys(EXT).find((k) => EXT[k] === ext) || ''
  return { ok: true, url: data.signedUrl, type }
}

/* ───────── STEP-98: consent forms (signer's ID in the private 'ids' bucket: <family>/<file>) ───────── */
async function signConsent({ riderId, docId, version, lang, signerName, relation, signature, idFile, idPath, answers }) {
  let path = idPath || null
  if (!path) {
    const type = typeOf(idFile || {})
    if (!idFile || !['image/jpeg', 'image/png', 'image/heic', 'image/heif'].includes(type)) return { ok: false, code: 'consentId' }
    if (idFile.size > 10 * 1024 * 1024) return { ok: false, code: 'fileTooBig' }
    const rider = lastRiders.find((r) => r.id === riderId)
    if (!rider) return { ok: false, code: 'notFound' }
    path = `${rider.family_id || rider.familyId}/${Date.now()}.${EXT[type]}`
    const up = await sb.storage.from('ids').upload(path, idFile, { contentType: type, upsert: false })
    if (up.error) { console.error('[hipico] id upload failed', up.error); return { ok: false, code: 'uploadFailed' } }
  }
  return call('sign_consent', { p: { rider: riderId, document: docId, version, lang, signer_name: signerName, relation, signature, id_path: path, answers: answers || {}, user_agent: navigator.userAgent } })
}
async function idPhotoUrl(path) {
  if (!path) return { ok: false, code: 'notFound' }
  const { data, error } = await sb.storage.from('ids').createSignedUrl(path, 600)
  return error ? { ok: false, code: 'network' } : { ok: true, url: data.signedUrl }
}
const setConsentsRequired = (on) => call('set_consents_required', { p_on: Boolean(on) })

/* ───────── STEP-103: Documentos (documents to sign + the club's private files in 'club-docs') ───────── */
const saveConsentDoc = (f) => call('save_consent_document', { p: { id: f.id || null, title_es: f.titleEs, body_es: f.bodyEs, title_en: f.titleEn || null, body_en: f.bodyEn || null, scope: f.scope, required: f.required } })
const setConsentDocActive = (id, on) => call('set_consent_document_active', { p_id: id, p_on: Boolean(on) })
const DOC_TYPES = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
const docType = (file) => file.type || DOC_TYPES[file.name.split('.').pop().toLowerCase()] || ''
const fileMeta = (m, fallback) => ({
  title: String(m.title || '').trim() || fallback, category: m.category || 'other', family_id: m.familyId || null, horse_id: m.horseId || null,
  doc_date: m.docDate || null, expires_on: m.expiresOn || null, notes: String(m.notes || '').trim() || null,
})
async function putClubFile(file) {
  const type = docType(file)
  if (!Object.values(DOC_TYPES).includes(type)) return { error: 'fileType' }
  if (file.size > 25 * 1024 * 1024) return { error: 'fileTooBig' }
  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, '_')}`
  const up = await sb.storage.from('club-docs').upload(path, file, { contentType: type, upsert: false })
  return up.error ? { error: 'uploadFailed' } : { path, type }
}
async function uploadClubFile(file, meta) {
  if (!file) return { ok: false, code: 'missing' }
  const put = await putClubFile(file)
  if (put.error) return { ok: false, code: put.error }
  const res = await sb.from('club_files').insert({ ...fileMeta(meta, file.name), path: put.path, file_name: file.name, mime: put.type, size_bytes: file.size })
  if (res.error) {
    // Only undo a rejected write. A lost response may mean the insert succeeded.
    if (res.status >= 400 && res.status < 500) await sb.storage.from('club-docs').remove([put.path])
    return { ok: false, code: 'network' }
  }
  await refresh(); return { ok: true }
}
async function saveClubFile(id, meta, file) {
  let previous
  let extra = {}
  if (file) {
    const row = await sb.from('club_files').select('path').eq('id', id).single()
    if (row.error || !row.data?.path) return { ok: false, code: 'network' }
    previous = row.data.path
    const put = await putClubFile(file)
    if (put.error) return { ok: false, code: put.error }
    extra = { path: put.path, file_name: file.name, mime: put.type, size_bytes: file.size }
  }
  const update = sb.from('club_files').update({ ...fileMeta(meta, meta.title || 'Documento'), ...extra, updated_at: new Date().toISOString() }).eq('id', id)
  if (previous) update.eq('path', previous)
  const res = await update.select('id').single()
  if (res.error) {
    if (extra.path && res.status >= 400 && res.status < 500) await sb.storage.from('club-docs').remove([extra.path])
    return { ok: false, code: 'network' }
  }
  // Keep the original until the replacement is confirmed.
  const removed = previous && await sb.storage.from('club-docs').remove([previous])
  await refresh()
  return removed?.error ? { ok: false, code: 'network' } : { ok: true }
}
async function deleteClubFile(id) {
  const { data: row } = await sb.from('club_files').select('path').eq('id', id).single()
  if (!row?.path) return { ok: false, code: 'network' }
  // Keep the record available for a retry if storage cannot remove the file.
  const removed = await sb.storage.from('club-docs').remove([row.path])
  if (removed.error) return { ok: false, code: 'network' }
  const res = await sb.from('club_files').delete().eq('id', id).eq('path', row.path).select('id').single()
  if (res.error) return { ok: false, code: 'network' }
  await refresh(); return { ok: true }
}
/* STEP-108: management users */
const addAdmin = (email, name) => call('add_admin', { p_email: email, p_name: name })
const removeAdmin = (email) => call('remove_admin', { p_email: email })
async function clubFileUrl(f) {
  const { data, error } = await sb.storage.from('club-docs').createSignedUrl(f.path, 600)
  return error ? { ok: false, code: 'network' } : { ok: true, url: data.signedUrl }
}

async function saveSettings(fields) {
  const clabe = (fields.clabe || '').replace(/\s/g, '')
  if (clabe && !/^\d{18}$/.test(clabe)) return { ok: false, code: 'badClabe' }
  const { error } = await sb.from('club_settings').update({
    bank_name: fields.bankName?.trim() || null, account_holder: fields.accountHolder?.trim() || null,
    clabe: clabe || null, updated_at: new Date().toISOString(),
  }).eq('id', 1)
  if (error) return { ok: false, code: 'network' }
  await refresh()
  return { ok: true }
}

export const actions = {
  sendLink,
  verifyCode,
  logout,
  resume,
  signInPassword,
  setPassword,
  login: async () => ({ ok: false, code: 'notFound' }),
  resetDemo: async () => ({ ok: false, code: 'notFound' }),
  bookClass: ({ riderId, slotId, date }) => call('book_class', { p_rider: riderId, p_slot: slotId, p_date: date }),
  cancelBooking: (id) => call('cancel_booking', { p_booking: id }),
  markAttendance: (id, status) => call('mark_attendance', { p_booking: id, p_status: status }),
  choosePlan: ({ riderId, classes, month }) => call('choose_plan', { p_rider: riderId, p_classes: classes, p_month: month }),
  changePlan: ({ riderId, classes }) => call('change_plan', { p_rider: riderId, p_classes: classes }),
  requestBoardingPayment: (familyId) => call('request_boarding_payment', { p_family: familyId ?? null }),
  markPaid: (id, method) => call('mark_paid', { p_payment: id, p_method: method }),
  registerCamp: ({ eventId, riderId }) => call('register_camp', { p_event: eventId, p_rider: riderId }),
  assignClassHorse: (booking, horse) => call('assign_class_horse', { p_booking: booking, p_horse: horse }),
  availableRentals: async ({ date, time, hours }) => {
    const { data, error } = await sb.rpc('available_rentals', { p_date: date, p_time: time, p_hours: hours })
    return error ? null : data
  },
  bookRental: ({ date, time, hours, horseId }) => call('book_rental', { p_date: date, p_time: time, p_hours: hours, p_horse: horseId }),
  createFamily,
  saveFamily,
  setFamilyActive,
  deleteFamily,
  selfSignup,
  uploadReceipt,
  payAtClub: (id) => call('pay_at_club', { p_payment: id }),
  saidPaidAtClub: (id) => call('said_paid_at_club', { p_payment: id }),
  simulateCardPayment: async () => ({ ok: false, code: 'cardOff' }), // only the demo pretends; the real app goes to Mercado Pago
  saveSlot,
  saveInstructor,
  updateHorses, saveHorse,
  cancelClassDate,
  reopenClassDate,
  createClasses,
  editClass,
  cancelClassRange,
  copyWeek,
  addClosedDates,
  saveClosedWeekdays,
  saveReminderSettings,
  deleteClosedDate,
  markClassAttended,
  reviewReceipt,
  receiptUrl,
  saveSettings,
  bookSingleClass, addPack,
  saveClassPrices,
  saveHorseCare,
  addHealth,
  updateHealth,
  deleteHealth,
  sellHorse,
  uploadHorsePhoto,
  removeHorsePhoto,
  addOwnHorsePhoto,
  setHorsePhotoHidden,
  horsePhotoUrl,
  saveEmployee,
  paySalary,
  saveExpense,
  deleteExpense,
  saveCategory,
  saveModules,
  savePromoteDemo,
  placeShopOrder,
  setShopOrderStatus,
  saveShopProduct,
  setShopProductActive,
  uploadShopPhoto, uploadTeamPhoto, teamPhotoUrl,
  loadFreCatalog,
  saveFreSettings,
  setFreHidden,
  setFreAudience,
  syncFre,
  sendWishlist,
  setWishlistStatus,
  convertWishlist,
  markContactMessage: (id, status) => call('mark_contact_message', { p_id: id, p_status: status }),
  addAdmin, removeAdmin, signConsent, idPhotoUrl, setConsentsRequired, saveConsentDoc, setConsentDocActive, uploadClubFile, saveClubFile, deleteClubFile, clubFileUrl,
  refreshData: async () => { await refresh(); return { ok: true } },
}
