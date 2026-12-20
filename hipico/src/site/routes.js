import { LIVE_POSTS, learnIndexPath, postPath } from './learn/posts.js'
// Each entry supplies both language versions for routing, navigation and the static build.
export const pages = [
  {
    key: 'home', image: '/video/hero-1-jump.webp',
    es: { path: '/', label: 'Inicio', title: 'Equitación en Playa del Carmen · Hípico Riviera Maya',
      description: 'Aprende a montar en Paamul, cerca de Playa del Carmen. Explora clases de equitación para niños y adultos, salto, equinoterapia y pensión para caballos.' },
    en: { path: '/en', label: 'Home', title: 'Riding lessons in Playa del Carmen · Hípico Riviera Maya',
      description: 'Learn to ride in Paamul near Playa del Carmen. Explore riding lessons for children and adults, show jumping, equine therapy and boarding for your horse.' },
    fr: { path: '/fr', label: 'Accueil', title: 'Équitation à Playa del Carmen · Hípico Riviera Maya',
      description: "Apprenez à monter à Paamul, près de Playa del Carmen : cours d'équitation pour enfants et adultes, saut d'obstacles, équithérapie et pension pour chevaux." },
    ru: { path: '/ru', label: 'Главная', title: 'Верховая езда в Плайя-дель-Кармен · Hípico Riviera Maya',
      description: 'Научитесь ездить верхом в Паамуле рядом с Плайя-дель-Кармен: уроки верховой езды для детей и взрослых, конкур, иппотерапия и постой для вашей лошади.' },
  },
  {
    key: 'shop', image: '/img/shop/hero.webp',
    es: { path: '/tienda', label: 'Tienda', title: 'Tienda de equitación en Paamul · Hípico Riviera Maya',
      description: 'Elige pantalones, camisas y accesorios de equitación FreeRide para tus clases. Consulta tallas, colores y precios, y recoge tu pedido en el club en Paamul.' },
    en: { path: '/en/shop', label: 'Shop', title: 'Equestrian shop in Paamul · Hípico Riviera Maya',
      description: 'Shop FreeRide riding breeches, shirts and accessories for your lessons. Check colours, sizes and prices online and pick up your order at the club in Paamul.' },
    fr: { path: '/fr/boutique', label: 'Boutique', title: 'Boutique équestre à Paamul · Hípico Riviera Maya',
      description: "Pantalons, chemises et accessoires d'équitation FreeRide pour vos cours. Tailles, couleurs et prix en ligne, et retrait de votre commande au club à Paamul." },
    ru: { path: '/ru/magazin', label: 'Магазин', title: 'Конный магазин в Паамуле · Hípico Riviera Maya',
      description: 'Бриджи, рубашки и аксессуары для верховой езды FreeRide для ваших занятий. Размеры, цвета и цены онлайн, а заказ можно забрать в клубе в Паамуле.' },
  },
  {
    key: 'visit', image: '/img/visit/jungle-road.webp', alt: 'jungleRoad', position: '50% 62%',
    es: { path: '/visitanos', label: 'Visítanos', title: 'Cómo llegar a Paamul · Hípico Riviera Maya',
      description: 'Encuentra el Hípico Riviera Maya en Paamul, cerca de Playa del Carmen. Consulta el mapa, pide indicaciones o escríbenos para agendar tu clase muestra.' },
    en: { path: '/en/visit', label: 'Visit us', title: 'Directions to Paamul · Hípico Riviera Maya',
      description: 'Find Hípico Riviera Maya in Paamul, near Playa del Carmen. See the map, get directions to the riding club or contact us to book your first riding lesson.' },
    fr: { path: '/fr/nous-rendre-visite', label: 'Nous rendre visite', title: 'Venir à Paamul · Hípico Riviera Maya',
      description: "Trouvez Hípico Riviera Maya à Paamul, près de Playa del Carmen. Consultez la carte, obtenez l'itinéraire ou écrivez-nous pour réserver un cours d'essai." },
    ru: { path: '/ru/kontakty', label: 'Как нас найти', title: 'Как добраться до Паамула · Hípico Riviera Maya',
      description: 'Найдите Hípico Riviera Maya в Паамуле рядом с Плайя-дель-Кармен. Смотрите карту, стройте маршрут или напишите нам, чтобы записаться на пробное занятие.' },
  },
  {
    key: 'learn', image: '/video/hero-2-face.webp', alt: 'hero',
    es: { path: learnIndexPath('es'), label: 'Blog', title: 'Blog: guías sobre caballos · Hípico Riviera Maya',
      description: 'Blog del club con guías claras sobre caballos: razas, alimentación, salud, equipo y estilos de monta, con fuentes de veterinarios y federaciones ecuestres.' },
    en: { path: learnIndexPath('en'), label: 'Blog', title: 'Blog: horse guides · Hípico Riviera Maya',
      description: 'The club blog with clear guides about horses: breeds, feeding, health, tack and riding styles, with sources from vet schools and equestrian federations.' },
    fr: { path: learnIndexPath('fr'), label: 'Blog', title: 'Blog : guides sur les chevaux · Hípico Riviera Maya',
      description: "Le blog du club, avec des guides clairs sur les chevaux : races, alimentation, santé, matériel et styles d'équitation, sources vétérinaires à l'appui." },
    ru: { path: learnIndexPath('ru'), label: 'Блог', title: 'Блог: всё о лошадях · Hípico Riviera Maya',
      description: 'Блог клуба с понятными статьями о лошадях: породы, кормление, здоровье, снаряжение и стили верховой езды, с источниками ветеринарных школ и федераций.' },
  },
  {
    key: 'privacy', hidden: true, image: '/video/paddock-herd.webp',
    es: { path: '/aviso-de-privacidad', label: 'Aviso de privacidad', title: 'Aviso de privacidad · Hípico Riviera Maya',
      description: 'Cómo usa Hípico Riviera Maya tus datos: qué guardamos al escribirnos o inscribirte, las cookies de medición y publicidad, y cómo pedir acceso o borrarlos.' },
    en: { path: '/en/privacy', label: 'Privacy notice', title: 'Privacy notice · Hípico Riviera Maya',
      description: 'How Hípico Riviera Maya uses your data: what we keep when you write or enrol, the measurement and ad cookies, and how to ask us to see or delete your data.' },
    fr: { path: '/fr/confidentialite', label: 'Confidentialité', title: 'Confidentialité · Hípico Riviera Maya',
      description: "Comment Hípico Riviera Maya utilise vos données : ce que nous gardons quand vous écrivez ou vous inscrivez, les cookies de mesure et comment les supprimer." },
    ru: { path: '/ru/konfidentsialnost', label: 'Конфиденциальность', title: 'Конфиденциальность · Hípico Riviera Maya',
      description: 'Как Hípico Riviera Maya использует ваши данные: что мы храним, когда вы пишете или записываетесь, cookies для измерения и как запросить доступ или удаление.' },
  },
  // One page per published post (STEP-89): off the menus, under Blog in the crumbs.
  ...LIVE_POSTS.map((post) => ({
    key: 'post-' + post.id, post: post.id, parent: 'learn', hidden: true, image: post.cover?.src || post.photo.src,
    es: { path: postPath(post, 'es'), label: post.es.label, title: post.es.title + ' · Hípico Riviera Maya', description: post.es.description },
    en: { path: postPath(post, 'en'), label: post.en.label, title: post.en.title + ' · Hípico Riviera Maya', description: post.en.description },
    fr: { path: postPath(post, 'fr'), label: post.fr.label, title: post.fr.title + ' · Hípico Riviera Maya', description: post.fr.description },
    ru: { path: postPath(post, 'ru'), label: post.ru.label, title: post.ru.title + ' · Hípico Riviera Maya', description: post.ru.description },
  })),
]
export const languages = ['es', 'en', 'fr', 'ru']
export const publicRoutes = pages.flatMap(page => languages.map(lang => ({ ...page[lang], lang, page })))
export const routeFor = path => publicRoutes.find(r => r.path === (path.replace(/\/+$/, '') || '/'))
export const pagePath = (key, lang) => pages.find(p => p.key === key)[lang].path

// Numbered sections of the home tour.
export const SECTIONS = [
  { key: 'classes', n: '01', es: 'clases', en: 'classes', fr: 'cours', ru: 'zanyatiya' },
  { key: 'services', n: '02', es: 'que-hacemos', en: 'what-we-do', fr: 'ce-que-nous-faisons', ru: 'chto-my-delaem' },
  { key: 'competitions', n: '03', es: 'competencias', en: 'show-jumping', fr: 'concours', ru: 'konkur' },
  { key: 'team', n: null, es: 'equipo', en: 'team', fr: 'equipe', ru: 'komanda' },
  { key: 'horses', n: null, es: 'caballos', en: 'horses', fr: 'chevaux', ru: 'loshadi' },
  { key: 'therapy', n: '04', es: 'equinoterapia', en: 'equine-therapy', fr: 'equitherapie', ru: 'ippoterapiya' },
  { key: 'boarding', n: '05', es: 'pension', en: 'boarding', fr: 'pension', ru: 'postoy' },
  { key: 'community', n: '06', es: 'comunidad', en: 'community', fr: 'communaute', ru: 'soobshchestvo' },
  { key: 'app', n: '07', es: 'app', en: 'app', fr: 'app', ru: 'prilozhenie' },
  { key: 'visit', n: '10', es: 'visitanos', en: 'visit', fr: 'nous-rendre-visite', ru: 'kontakty' },
]
// Places inside a section that old links point to.
export const ANCHORS = { sales: { es: 'venta-de-caballos', en: 'horses-for-sale', fr: 'chevaux-a-vendre', ru: 'loshadi-na-prodazhu' } }

export const sectionId = (key, lang) => (SECTIONS.find((s) => s.key === key) || ANCHORS[key])?.[lang] || ''
export const homePath = (lang) => pagePath('home', lang)

// Keep printed links useful until each topic has a dedicated page.
export function topicPath(key, lang) {
  return pages.find(p => p.key === key)?.[lang].path || homePath(lang) + '#' + sectionId(key, lang)
}

export const OLD_PAGES = {
  es: { clases: 'classes', precios: 'classes', pension: 'boarding', competencias: 'competitions', equinoterapia: 'therapy', eventos: 'camps', campamentos: 'community', caballos: 'horses', equipo: 'team', contacto: 'visit' },
  en: { lessons: 'classes', prices: 'classes', boarding: 'boarding', 'show-jumping': 'competitions', 'equine-therapy': 'therapy', 'events-and-camps': 'camps', camps: 'community', 'horses-for-sale': 'sales', horses: 'horses', team: 'team', contact: 'visit' },
}

// Event bookmarks keep the permanent camps address. While camps are on the
// home tour, a temporary redirect lets that address become a page later.
export function legacyTarget(key, lang) {
  return key === 'camps' ? (lang === 'es' ? '/campamentos' : '/en/camps') : topicPath(key, lang)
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
  if (routeFor(path)) return routeFor(path).lang
  for (const l of ['en', 'fr', 'ru']) if (path === '/' + l || path.startsWith('/' + l + '/')) return l
  if (OLD_PAGES.es[path.slice(1)]) return 'es'
  return null
}
