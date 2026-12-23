// Realistic demo data, generated relative to "today" so the demo always looks alive.
import { REAL_HORSE_ROSTER } from './realHorses.js'
import { planPrice, BOARDING_MONTHLY, CAMP } from './prices.js'
import {
  todayKey, addDays, weekdayOf, monthKeyOf, monthEnd, nextMonthKey, hoursUntil, toInstant,
} from '../lib/time.js'
import { horseOrder } from './queries.js'
import { shopOrdersSeed, shopProductsSeed } from './shopSeed.js'
import { freCatalogSeed, wishlistsSeed } from './freSeed.js'

export const DEMO_FAMILY_ID = 'f1'

const grooms = ['Carlos', 'Pepe', 'David', 'Mario', 'Fran', 'Jorgito', 'Hector', 'Trino'].map((name, i) => ({
  id: 'g' + i, name, role: 'groom', titleEs: 'Caballerango', titleEn: 'Groom', active: true, public: false, sort: 10 + i,
}))
// The club's real team (data/team.md, live database): never invented people, also in the demo.
const person = (id, name, role, sort, titleEs, titleEn, taglineEs, taglineEn, photo, photoRiding) => ({
  id, name, role, sort, titleEs, titleEn, taglineEs, taglineEn, bioEs: taglineEs, bioEn: taglineEn, photo, photoRiding, active: true, public: true, disciplines: [],
})
const instructors = [
  person('i4', 'Mara', 'owner', 0, 'Fundadora · Hípico Riviera Maya', 'Founder · Hípico Riviera Maya',
    'La gran amazona del club: compite, sube al podio y te contagia las ganas de llegar ahí.', "The club's grand horsewoman: she competes, reaches the podium, and makes you want to get there too.",
    '/img/team/club/mara-wills.webp', '/img/team/club/mara-wills-podium.webp'),
  person('i2', 'Ro', 'instructor', 1, 'Instructor de salto', 'Show jumping instructor',
    'Si quieres saltar más alto, es con él.', "If you want to jump higher, he's your coach.", '/img/team/club/ro.webp', '/img/team/club/ro-riding.webp'),
  person('i1', 'Emi', 'instructor', 2, 'Instructora', 'Instructor',
    'Estricta en la pista, por eso tus bases quedan firmes; su sonrisa llega cuando lo haces bien.', 'Strict in the arena, which is why your basics stick; her smile comes when you get it right.',
    '/img/team/club/emi-2.webp', '/img/team/club/emi-candid.webp'),
  person('nati', 'Nati', 'instructor', 3, 'Instructora', 'Instructor',
    'Joven, pero ya es una amazona estelar: compite y gana.', 'Young, but already a stellar rider: she competes and wins.', '/img/team/club/nati.webp', null),
  person('nico', 'Nico', 'staff', 5, 'Café del club', 'Club café',
    'Gracias a él nadie se queda con hambre ni con sed. Su café es donde el club se junta a platicar.', 'Thanks to him, nobody goes hungry or thirsty. His café is where the club gathers to talk.',
    '/img/team/club/nico.webp', null),
  ...grooms,
  { id: 'maintenance', name: 'Oscar', role: 'staff', titleEs: 'Mantenimiento', titleEn: 'Maintenance', active: true, public: false, sort: 30 },
]

const REAL_HORSES = {
  Vainilla: ['Pinto', []], Suri: ['Alazán', ['suri-1']], Ziva: ['Pinto alazán', ['ziva-2', 'ziva-1']], 'Rosa Negra': ['Negra', ['rosa-negra-1']],
  Ginto: ['Castaño oscuro', ['ginto-1', 'ginto-2']], Fabian: ['Castaño oscuro', ['fabian-1', 'fabian-2']], 'Holy Moly': ['Ruano', ['holy-moly-1']],
  Luminous: ['Pinto alazán', []],
}

// STEP-102: the demo shows the stables' real horses (src/data/realHorses.js), nothing invented: no breed, age, height,
// level or price until Mara gives them. The sample families' boarded horses are three real private horses (Rio, Ibalak,
// Fabian), owned by those sample families in the demo only.
const DEMO_OWNED = { Rio: ['h6', 'f1'], Ibalak: ['h7', 'f2'], Fabian: ['h8', 'f3'] }
const groomIdOf = (name) => grooms.find((g) => g.name === name)?.id || null
const slugOf = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const horses = REAL_HORSE_ROSTER.map((r) => {
  const owned = DEMO_OWNED[r.name]
  return {
    id: owned ? owned[0] : 'hr-' + slugOf(r.name), name: r.name, type: owned ? 'boarded' : 'school',
    ...(owned ? { ownerFamilyId: owned[1] } : {}),
    coat: REAL_HORSES[r.name]?.[0], groomId: groomIdOf(r.groom), groomNote: r.note || null,
    tags: [...r.tags], photos: [...r.photos], photosPublic: [...r.public], public: true,
    noRent: ['H', 'Rosa Negra', 'Nylah'].includes(r.name),
  }
})

/** Daily ration and health history for the sample horses (realistic, all made up). */
function horseSample(today) {
  const d = (n) => addDays(today, n)
  const feed = (alfalfa, avena, conc) => [
    { type: 'Alfalfa', kg: alfalfa }, ...(avena ? [{ type: 'Avena', kg: avena }] : []), ...(conc ? [{ type: 'Concentrado', kg: conc }] : []),
  ]
  const horseCare = [
    { horseId: 'h6', feed: feed(3, 1, 1.5), rationsPerDay: 3, supplements: 'Biotina para cascos', notes: 'Heno remojado; revisar vendas después de entrenar.' },
    { horseId: 'h7', feed: feed(2.5, 0.5, 0.5), rationsPerDay: 2, supplements: 'Sal mineral', notes: '' },
    { horseId: 'h8', feed: feed(2, 0, 0.5), rationsPerDay: 3, supplements: '', notes: 'Poca avena: se pone nerviosa.' },
  ]
  let n = 0
  const e = (horseId, kind, done, next, note = '') => ({ id: `hh${++n}`, horseId, kind, doneOn: d(done), nextDue: next == null ? null : d(next), note })
  const horseHealth = [
    e('h6', 'vaccine', -175, 8, 'Influenza, tétanos y rinoneumonitis'), e('h6', 'farrier', -35, 7, 'Herrado de competencia'), e('h6', 'deworming', -40, 50, 'Pamoato de pirantel'), e('h6', 'vet', -15, null, 'Revisión de tendones: bien'),
    e('h7', 'vaccine', -60, 120, 'Influenza y tétanos'), e('h7', 'farrier', -28, 14, 'Solo recorte'),
    e('h8', 'deworming', -80, 10, 'Ivermectina'), e('h8', 'farrier', -30, 12, 'Herrado completo'),
  ]
  return { horseCare, horseHealth }
}

/** Messages from the website's contact form (made up): two new, one already answered. */
function contactSample(today) {
  const at = (days, hour) => `${addDays(today, days)}T${String(hour).padStart(2, '0')}:20:00.000Z`
  return [
    { id: 'cm1', name: 'Mariana Ruiz', phone: '+52 998 234 5678', email: null, channel: 'whatsapp', service: 'classes', page: '/', lang: 'es', status: 'new', answeredAt: null,
      createdAt: at(0, 14), message: 'Me interesa: Clases\nMi hija tiene 7 años y nunca ha montado. ¿Qué días hay clase muestra por la tarde?' },
    { id: 'cm2', name: 'Tom Becker', phone: null, email: 'tom.becker@ejemplo.com', channel: 'email', service: 'boarding', page: '/en', lang: 'en', status: 'new', answeredAt: null,
      createdAt: at(-2, 21), message: "I'm interested in: Boarding\nWe're moving to Playa del Carmen in January with our mare. Do you have a free stall, and what does the monthly price include?" },
    { id: 'cm3', name: 'Carla Domínguez', phone: '+52 984 765 4321', email: 'carla.dominguez@ejemplo.com', channel: 'whatsapp', service: null, page: '/', lang: 'es', status: 'answered', answeredAt: at(-5, 16),
      createdAt: at(-6, 18), message: 'Queremos organizar una fiesta de cumpleaños para 12 niños en noviembre. ¿Manejan paquetes con paseo a caballo?' },
  ]
}

const families = [
  { id: 'f1', email: 'paola.hernandez@ejemplo.com', name: 'Familia Hernández', contact: 'Paola Hernández', phone: '+52 984 111 2233' },
  { id: 'f2', email: 'jorge.martinez@ejemplo.com', name: 'Familia Martínez', contact: 'Jorge Martínez', phone: '+52 984 222 3344' },
  { id: 'f3', email: 'andrea.ortega@ejemplo.com', name: 'Familia Ortega', contact: 'Andrea Ortega', phone: '+52 984 333 4455' },
  { id: 'f4', email: 'luis.gonzalez@ejemplo.com', name: 'Familia González', contact: 'Luis González', phone: '+52 984 444 5566' },
  { id: 'f5', email: 'carmen.ruiz@ejemplo.com', name: 'Familia Ruiz', contact: 'Carmen Ruiz', phone: '+52 984 555 6677' },
  { id: 'f6', email: 'ricardo.navarro@ejemplo.com', name: 'Familia Navarro', contact: 'Ricardo Navarro', phone: '+52 984 666 7788' },
]

// level: beginner | intermediate | advanced. horseId = own boarded horse (optional)
const riders = [
  { id: 'r1', familyId: 'f1', name: 'Valentina', age: 11, level: 'intermediate', horseId: 'h6', plan: 8 },
  { id: 'r2', familyId: 'f1', name: 'Mateo', age: 8, level: 'beginner', plan: 4 },
  { id: 'r3', familyId: 'f2', name: 'Camila', age: 14, level: 'advanced', horseId: 'h7', plan: 12 },
  { id: 'r4', familyId: 'f3', name: 'Santiago', age: 10, level: 'beginner', plan: 4 },
  { id: 'r5', familyId: 'f3', name: 'Regina', age: 13, level: 'intermediate', horseId: 'h8', plan: 8 },
  { id: 'r6', familyId: 'f4', name: 'Emilia', age: 9, level: 'beginner', plan: 8 },
  { id: 'r7', familyId: 'f5', name: 'Leonardo', age: 15, level: 'advanced', plan: 8 },
  { id: 'r8', familyId: 'f5', name: 'Lucía', age: 16, level: 'advanced', plan: 12 },
  { id: 'r9', familyId: 'f6', name: 'Ximena', age: 12, level: 'intermediate', plan: 8 },
  { id: 'r10', familyId: 'f6', name: 'Andrés', age: 7, level: 'beginner', plan: 4 },
]

// Weekly template. weekday: 0 = Sunday … 6 = Saturday. The demo club is closed on Mondays.
// arena: main | covered | jumping · discipline: basics | dressage | jumping | ponies
const S = (id, weekday, time, discipline, level, instructorId, arena, capacity) =>
  ({ id, weekday, time, duration: 60, discipline, level, instructorId, arena, capacity })
const CAP = { beginner: 3, intermediate: 4, advanced: 3 }
const slots = [
  S('s1', 0, '10:00', 'basics', 'beginner', 'i1', 'covered', CAP.beginner),
  S('s2', 0, '11:00', 'dressage', 'intermediate', 'i1', 'main', CAP.intermediate),
  S('s3', 0, '12:00', 'jumping', 'advanced', 'i2', 'jumping', CAP.advanced),
  S('s4', 2, '16:00', 'basics', 'beginner', 'i1', 'covered', CAP.beginner),
  S('s5', 2, '17:00', 'jumping', 'intermediate', 'i2', 'jumping', CAP.intermediate),
  S('s6', 2, '18:00', 'dressage', 'advanced', 'i1', 'main', CAP.advanced),
  S('s7', 3, '16:00', 'basics', 'beginner', 'i1', 'covered', CAP.beginner),
  S('s8', 3, '17:00', 'dressage', 'intermediate', 'i1', 'main', CAP.intermediate),
  S('s9', 3, '18:00', 'jumping', 'advanced', 'i4', 'jumping', CAP.advanced),
  S('s10', 4, '16:00', 'basics', 'beginner', 'i4', 'covered', CAP.beginner),
  S('s11', 4, '17:00', 'jumping', 'intermediate', 'i2', 'jumping', CAP.intermediate),
  S('s12', 4, '18:00', 'dressage', 'advanced', 'i1', 'main', CAP.advanced),
  S('s13', 5, '16:00', 'basics', 'beginner', 'i1', 'covered', CAP.beginner),
  S('s14', 5, '17:00', 'dressage', 'intermediate', 'i1', 'main', CAP.intermediate),
  S('s15', 5, '18:00', 'jumping', 'advanced', 'i2', 'jumping', CAP.advanced),
  S('s16', 6, '09:00', 'ponies', 'beginner', 'i1', 'covered', CAP.beginner),
  S('s17', 6, '10:00', 'jumping', 'intermediate', 'i2', 'jumping', CAP.intermediate),
  S('s18', 6, '10:00', 'basics', 'beginner', 'i1', 'main', CAP.beginner),
  S('s19', 6, '11:00', 'dressage', 'advanced', 'i1', 'main', CAP.advanced),
  S('s20', 6, '12:00', 'jumping', 'advanced', 'i2', 'jumping', CAP.advanced),
]

// Deterministic PRNG so every reset produces the same-feeling demo.
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Owner's panel sample: staff, a few expenses, one horse for sale. */
function ownerSample(today) {
  const d = (n) => addDays(today, n)
  // Salaries go out on the 15th and on the month's last day.
  const month = monthKeyOf(today)
  const lastMonthEnd = addDays(`${month}-01`, -1)
  const day = Number(today.slice(8, 10))
  const nextHalf = day <= 15 ? `${month}-15` : monthEnd(month)
  const lastHalf = day > 15 ? `${month}-15` : lastMonthEnd
  return {
    // Sample payroll: no real person with a made-up salary (Ivana, 18 Dec), rows named by role.
    employees: [
      { id: 'e1', name: 'Instructor · ejemplo', role: 'instructor', salary: 9000, frequency: 'quincenal', nextPayDate: nextHalf, active: true, workingDays: 'Ma–D' },
      { id: 'e3', name: 'Caballerango · ejemplo', role: 'groom', salary: 7200, frequency: 'mensual', nextPayDate: monthEnd(month), active: true, workingDays: 'L–S' },
    ],
    salaryPayments: [
      { id: 'sp1', employeeId: 'e1', paidOn: lastHalf, amount: 9000, method: 'transfer' },
      { id: 'sp3', employeeId: 'e3', paidOn: lastMonthEnd, amount: 7200, method: 'cash' },
    ],
    expenseCategories: ['Alimento', 'Veterinario', 'Herrero', 'Renta', 'Servicios', 'Otros'].map((name, i) => ({ id: `ec${i + 1}`, name, active: true })),
    expenses: [
      { id: 'x1', spentOn: d(-2), categoryId: 'ec1', amount: 14800, note: 'Pacas de alfalfa' },
      { id: 'x2', spentOn: d(-9), categoryId: 'ec3', amount: 3600, note: '6 caballos' },
      { id: 'x3', spentOn: d(-15), categoryId: 'ec4', amount: 18000, note: '' },
      { id: 'x4', spentOn: d(-33), categoryId: 'ec1', amount: 13900, note: '' },
      { id: 'x5', spentOn: d(-40), categoryId: 'ec2', amount: 2400, note: 'Vacunas' },
    ],
    horseSales: [],
    ...horseSample(today),
  }
}

export function createSeed() {
  const rand = rng(20240611)
  const today = todayKey()
  const month = monthKeyOf(today)
  const nextMonth = nextMonthKey(month)
  // A sample holiday: the next 2 November (1 November when the 2nd is a Monday, the day the club already closes).
  const nov2 = `${Number(today.slice(0, 4)) + (today > `${today.slice(0, 4)}-11-02` ? 1 : 0)}-11-02`
  const holiday = weekdayOf(nov2) === 1 ? addDays(nov2, -1) : nov2
  const nearMonthEnd = monthEnd(month) <= addDays(today, 7)
  const monthStart = `${month}-01`
  const prevMonth = (m) => monthKeyOf(addDays(`${m}-01`, -1))
  const pastMonths = [prevMonth(prevMonth(month)), prevMonth(month)]
  // Nothing is ever dated after now.
  const stamp = (key, time = '10:00') => new Date(Math.min(toInstant(key, time).getTime(), Date.now())).toISOString()
  const notAfterToday = (key) => (key > today ? today : key)
  let n = 0
  const id = (p) => `${p}${++n}`

  // Plans: every rider has a plan for the current month (and next month when it's close), and paid ones in the last two months.
  const plans = []
  const payments = []
  for (const r of riders) {
    for (const m of pastMonths) {
      plans.push({ id: id('pl'), riderId: r.id, month: m, total: r.plan, used: 0, paid: true })
      const paidOn = addDays(`${m}-01`, Math.floor(rand() * 4))
      payments.push({
        id: id('pay'), familyId: r.familyId, service: 'plan', amount: planPrice(r.plan), status: 'paid',
        method: rand() < 0.5 ? 'cash' : 'transfer', createdAt: stamp(`${m}-01`), paidAt: stamp(paidOn), meta: { riderId: r.id, month: m, classes: r.plan },
      })
    }
    // Demo family renews next month themselves (shows the "pay at the club" flow).
    const months = nearMonthEnd && r.familyId !== DEMO_FAMILY_ID ? [month, nextMonth] : [month]
    for (const m of months) {
      const pending = r.id === 'r5' && m === month // Regina: renewal pending
      plans.push({ id: id('pl'), riderId: r.id, month: m, total: r.plan, used: 0, paid: !pending })
      payments.push({
        id: id('pay'), familyId: r.familyId, service: 'plan', amount: planPrice(r.plan),
        status: pending ? 'pending' : 'paid', method: pending ? null : (rand() < 0.5 ? 'cash' : 'transfer'),
        createdAt: stamp(m === month ? monthStart : today), paidAt: pending ? null : stamp(m === month ? notAfterToday(addDays(monthStart, 1)) : today),
        meta: { riderId: r.id, month: m, classes: r.plan },
      })
    }
  }
  const planFor = (riderId, m) => plans.find((p) => p.riderId === riderId && p.month === m)

  // A paid rental this month, for the income report (its horse is busy for those hours).
  const rentals = [] // STEP-83N: no hourly rides
  const onRide = (horseId, date, time) => rentals.some((x) => x.horseId === horseId && x.date === date && time >= x.time &&
    Number(time.slice(0, 2)) < Number(x.time.slice(0, 2)) + x.hours)

  // Bookings across a window of -14 … +8 days.
  const bookings = []
  const occupied = {} // `${date}|${time}` -> Set(horseId)
  const book = (rider, slot, date, status) => {
    const plan = planFor(rider.id, monthKeyOf(date))
    if (!plan || plan.used >= plan.total) return false
    const clash = bookings.some((b) => b.riderId === rider.id && b.date === date && b.slotId === slot.id)
    const count = bookings.filter((b) => b.slotId === slot.id && b.date === date && b.status !== 'cancelled').length
    if (clash || count >= slot.capacity) return false
    const k = `${date}|${slot.time}`
    occupied[k] ||= new Set()
    let horseId = horses.find((h) => h.id === rider.horseId && h.tags.includes('escuela'))?.id
    // Same order as the app: a school horse at the rider's level first, then the nearest level.
    if (!horseId || occupied[k].has(horseId)) {
      horseId = horseOrder(horses, rider.level).find((h) => !occupied[k].has(h.id) && !onRide(h.id, date, slot.time))?.id
    }
    if (!horseId) return false
    occupied[k].add(horseId)
    plan.used += 1
    bookings.push({ id: id('b'), slotId: slot.id, date, riderId: rider.id, horseId, status, createdAt: stamp(addDays(date, -3)) })
    return true
  }

  const demoRiders = riders.filter((r) => r.familyId === DEMO_FAMILY_ID)
  const others = riders.filter((r) => r.familyId !== DEMO_FAMILY_ID)

  // 1) One upcoming full class (Mateo sees it disabled): next beginner slot ≥ 2 days away.
  for (let d = 2; d <= 7; d++) {
    const date = addDays(today, d)
    const slot = slots.find((s) => s.weekday === weekdayOf(date) && s.level === 'beginner')
    if (!slot) continue
    const fillers = others.filter((r) => r.level === 'beginner')
    if (fillers.filter((r) => planFor(r.id, monthKeyOf(date))).length < slot.capacity) continue
    fillers.slice(0, slot.capacity).forEach((r) => book(r, slot, date, 'booked'))
    break
  }

  // 2) Demo family history: a few past classes this month + one upcoming class each.
  for (const r of demoRiders) {
    let past = r.id === 'r1' ? 4 : 1
    for (let d = -1; d >= -28 && past > 0; d--) {
      const date = addDays(today, d)
      if (date < monthStart) break
      const slot = slots.find((s) => s.weekday === weekdayOf(date) && s.level === r.level)
      if (slot && book(r, slot, date, past === 2 && r.id === 'r1' ? 'noshow' : 'attended')) past--
    }
    for (let d = 1; d <= 8; d++) {
      const date = addDays(today, d)
      const slot = slots.find((s) => s.weekday === weekdayOf(date) && s.level === r.level)
      if (slot && hoursUntil(date, slot.time) > 24 && book(r, slot, date, 'booked')) break
    }
  }

  // 3) Everyone else: random attendance in the window.
  for (let d = -14; d <= 8; d++) {
    const date = addDays(today, d)
    for (const slot of slots.filter((s) => s.weekday === weekdayOf(date))) {
      const started = hoursUntil(date, slot.time) < 0
      const isToday = date === today
      for (const r of others.filter((o) => o.level === slot.level)) {
        const p = isToday ? 0.75 : 0.4
        if (rand() > p) continue
        const status = started ? (rand() < 0.1 ? 'noshow' : 'attended') : 'booked'
        book(r, slot, date, status)
      }
    }
  }

  // Boarding (pensión): Martínez & Ortega paid this month; Hernández pending.
  const boardingPay = (familyId, horseId, status, m = month) => BOARDING_MONTHLY > 0 && payments.push({
    id: id('pay'), familyId, service: 'boarding', amount: BOARDING_MONTHLY, status,
    method: status === 'paid' ? 'transfer' : null, createdAt: stamp(`${m}-01`),
    paidAt: status === 'paid' ? stamp(notAfterToday(addDays(`${m}-01`, 2))) : null, meta: { horseId, month: m },
  })
  for (const m of pastMonths) for (const [f, h] of [['f1', 'h6'], ['f2', 'h7'], ['f3', 'h8']]) boardingPay(f, h, 'paid', m)
  boardingPay('f1', 'h6', 'pending')
  // Hernández said they'd pay October's pensión at the office: it still gets its reminders until it's paid.
  if (BOARDING_MONTHLY > 0) payments[payments.length - 1].meta.payAtClub = addDays(today, -6)
  boardingPay('f2', 'h7', 'paid')
  boardingPay('f3', 'h8', 'paid')

  // Summer camp + registrations (Camila paid, Ximena pending deposit).
  const events = [{
    id: 'e1', type: 'camp', startDate: `${Number(month.slice(0, 4)) + (month.slice(5) > '07' ? 1 : 0)}-07-06`,
    endDate: `${Number(month.slice(0, 4)) + (month.slice(5) > '07' ? 1 : 0)}-07-31`,
    ages: '6–15', capacity: 24, price: CAMP.price, deposit: CAMP.deposit,
  }]
  const campRegistrations = []
  for (const [riderId, familyId, status] of [['r3', 'f2', 'paid'], ['r9', 'f6', 'pending']]) {
    const pay = {
      id: id('pay'), familyId, service: 'camp', amount: CAMP.deposit, status,
      method: status === 'paid' ? 'cash' : null, createdAt: stamp(addDays(today, -5)),
      paidAt: status === 'paid' ? stamp(addDays(today, -4)) : null, meta: { riderId, eventId: 'e1' },
    }
    // Ximena's family already sent a transfer receipt, waiting for review in Cobros.
    if (status === 'pending') Object.assign(pay, { receiptPath: 'sample', receiptStatus: 'review', receiptUploadedAt: stamp(addDays(today, -1)) })
    payments.push(pay)
    campRegistrations.push({ id: id('cr'), eventId: 'e1', riderId, paymentId: pay.id, createdAt: pay.createdAt })
  }


  const shop = shopOrdersSeed(families, (d) => stamp(addDays(today, d)))
  payments.push(...shop.payments)

  return {
    version: 17,
    seededAt: new Date().toISOString(),
    session: null,
    instructors,
    horses,
    families: families.map((f) => ({ ...f, active: true })),
    riders: riders.map(({ plan, ...r }) => ({ ...r, active: true, planClasses: plan, planStart: monthStart })),
    slots,
    plans,
    bookings,
    payments,
    events,
    campRegistrations,
    rentals,
    // Sample bank details for transfers (the real club fills in its own in Cobros).
    settings: { bankName: 'BBVA México', accountHolder: 'Hípico Riviera Maya S.A. de C.V.', clabe: '012180001234567895', modulePayroll: true, moduleProfit: true, moduleSales: true, closedWeekdays: [1], remindersOn: true, boardingDueDay: 1, reminderNote: null, promoteDemo: true, moduleShop: true, freMxnFactor: 23.7, freDiscount: 5, freHiddenTypes: [], freLastSync: new Date().toISOString(), freLastCount: 19 },
    closedDates: [{ id: 'cd1', startsOn: holiday, endsOn: holiday, note: 'Día de Muertos' }],
    ...ownerSample(today),
    cancellations: [], // single class dates cancelled by the club
    planChanges: [], // plan history: new / upgrade / downgrade
    contactMessages: contactSample(today),
    shopProducts: shopProductsSeed(),
    freCatalog: freCatalogSeed(),
    shopWishlists: wishlistsSeed(),
    shopOrders: shop.orders,
    nextId: n + 1,
  }
}
