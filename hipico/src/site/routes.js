// The club website is one page (/ in Spanish, /en in English) with numbered sections.
export const SECTIONS = [
  { key: 'classes', n: '01', es: 'clases', en: 'classes' },
  { key: 'services', n: '02', es: 'que-hacemos', en: 'what-we-do' },
  { key: 'competitions', n: '03', es: 'competencias', en: 'show-jumping' },
  { key: 'team', n: '04', es: 'equipo', en: 'team' },
  { key: 'horses', n: '05', es: 'caballos', en: 'horses' },
  { key: 'therapy', n: '06', es: 'equinoterapia', en: 'equine-therapy' },
  { key: 'boarding', n: '07', es: 'pension', en: 'boarding' },
  { key: 'community', n: '08', es: 'familias', en: 'families' },
  { key: 'app', n: '09', es: 'app', en: 'app' },
  { key: 'visit', n: '10', es: 'visitanos', en: 'visit' },
]
// Places inside a section that old links point to.
export const ANCHORS = { sales: { es: 'venta-de-caballos', en: 'horses-for-sale' } }

export const sectionId = (key, lang) => (SECTIONS.find((s) => s.key === key) || ANCHORS[key])?.[lang] || ''
export const homePath = (lang) => (lang === 'en' ? '/en' : '/')

// The old separate pages (and printed links to them) land on their section.
export const OLD_PAGES = {
  es: { clases: 'classes', precios: 'classes', pension: 'boarding', competencias: 'competitions', equinoterapia: 'therapy', eventos: 'community', caballos: 'horses', equipo: 'team', contacto: 'visit' },
  en: { lessons: 'classes', prices: 'classes', boarding: 'boarding', 'show-jumping': 'competitions', 'equine-therapy': 'therapy', 'events-and-camps': 'community', 'horses-for-sale': 'sales', horses: 'horses', team: 'team', contact: 'visit' },
}

/** The same place in the other language: a section id in one language → its id in the other. */
export function translateHash(hash, from, to) {
  const id = hash.replace(/^#/, '')
  const s = [...SECTIONS, ...Object.values(ANCHORS)].find((x) => x[from] === id)
  return s ? `#${s[to]}` : ''
}

/** The language a website address asks for (the app and the download page keep the visitor's own). */
export function siteLangOf(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/en' || path.startsWith('/en/')) return 'en'
  if (OLD_PAGES.es[path.slice(1)]) return 'es'
  return null
}
