// Prices in MXN, Mara's 2027 list. Anything she hasn't priced (pensión, parties, coaching, early stimulation) is 0 = hidden,
// never an invented number (STEP-83N). The camp price below is demo data only (the demo camp event). Live mode replaces them at sign-in with the `prices` table (management edits the class prices in
// Cobros → Precios de clases, the rest in Supabase → Table Editor). Keep the keys below in sync with that table.
export const CURRENCY = 'MXN'

export const PLANS = [
  { classes: 4, price: 3200 },
  { classes: 8, price: 5500 },
  { classes: 12, price: 7900 },
]
export const planPrice = (classes) => PLANS.find((p) => p.classes === classes)?.price ?? 0

export let BOARDING_MONTHLY = 0 // pensión completa por caballo / mes: 0 until Mara gives it


export const CAMP = { price: 12500, deposit: 3000 }

// Classes outside the packages: Clase muestra (one per rider), Clase suelta (no plan), Clase adicional (plan used up)
export const CLASS_PRICES = { trial: 250, single: 950, extra: 950 }
export const CLASS_KINDS = ['trial', 'single', 'extra']

// Mara's 2027 list (data/prices-2027.md): shown on the website; packages and rentals are not sold in the app yet.
export const SITE_PRICES = { enrollment_yearly: 2500, class_intro: 1250, class_private: 1600, pack_5: 4500, pack_10: 8500, pack_15: 12000, pack_20: 15000, rent_partial: 10500, rent_half: 13500 }

// "Desde" prices for quote-based services: 0 shows no price
export const FROM_PRICES = {
  birthday: 0,
  coaching: 0,
  earlyStim: 0,
}

/** Apply prices from the database: { plan_4: 2200, boarding_monthly: 9500, … }. */
export function applyPrices(map) {
  for (const p of PLANS) if (map[`plan_${p.classes}`] != null) p.price = map[`plan_${p.classes}`]
  if (map.boarding_monthly != null) BOARDING_MONTHLY = map.boarding_monthly
  for (const k of Object.keys(SITE_PRICES)) if (map[k] != null) SITE_PRICES[k] = map[k]
  for (const k of Object.keys(FROM_PRICES)) if (map[`from_${k}`] != null) FROM_PRICES[k] = map[`from_${k}`]
  for (const k of CLASS_KINDS) if (map[`class_${k}`] != null) CLASS_PRICES[k] = map[`class_${k}`]
}

const DEFAULTS = {
  ...Object.fromEntries(PLANS.map((p) => [`plan_${p.classes}`, p.price])),
  boarding_monthly: BOARDING_MONTHLY,
  ...SITE_PRICES,
  ...Object.fromEntries(Object.entries(FROM_PRICES).map(([k, v]) => [`from_${k}`, v])),
  ...Object.fromEntries(Object.entries(CLASS_PRICES).map(([k, v]) => [`class_${k}`, v])),
}
/** Back to the example prices (switching from live to the demo). */
export const resetPrices = () => applyPrices(DEFAULTS)
