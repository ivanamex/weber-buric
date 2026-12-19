// STEP-89 Blog (knowledge base; named Aprende until STEP-89B). Bodies are in content/aprende/<file>.<lang>.md (read by LearnPost through Vite);
// this file is plain JS so the prerender script can read it too. Health posts stay off the site (`live: false`)
// until Mara or the club's vet has read them; then set `reviewedBy` and `live: true`.
export const CATEGORIES = {
  health: { es: 'Salud', en: 'Health' },
  care: { es: 'Cuidado', en: 'Care' },
  breeds: { es: 'Razas', en: 'Breeds' },
  riding: { es: 'Equitación', en: 'Riding' },
  tack: { es: 'Equipo', en: 'Tack' },
}

const S = {
  umnColic: ['University of Minnesota Extension · Colic in your horse', 'https://extension.umn.edu/horse-health/colic-your-horse'],
  ucdColic: ['UC Davis Center for Equine Health · Colic happens', 'https://horsereport.vetmed.ucdavis.edu/node/1426'],
  ufColic: ['University of Florida IFAS · Colic in Horses (VM139)', 'https://ask.ifas.ufl.edu/publication/VM139'],
  vitals: ['University of Florida IFAS · Healthy Horse Vital Signs (VM282)', 'https://ask.ifas.ufl.edu/publication/VM282'],
  psuVitals: ['Penn State Extension · How to take your horse\'s vital signs', 'https://extension.psu.edu/how-to-take-your-horses-vital-signs'],
  ufHeat: ['University of Florida IFAS · Heat stress in horses (VM278)', 'https://ask.ifas.ufl.edu/publication/VM278'],
  ufAnhidrosis: ['University of Florida IFAS · Anhidrosis in the Horse (AN362)', 'https://ask.ifas.ufl.edu/publication/AN362'],
  osuGut: ['Ohio State University · The equine gastrointestinal tract', 'https://ohioline.osu.edu/factsheet/1022'],
  bhsGut: ['British Horse Society · The digestive system', 'https://www.bhs.org.uk/horse-care-and-welfare/health-care-management/horse-health/the-digestive-system/'],
  ufUlcers: ['University of Florida · Gastric ulcers and feeding (Warren)', 'https://extadmin.ifas.ufl.edu/media/extadminifasufledu/cflag/image/docs/fl-equine-institute/2013/Warren.pdf'],
  unlGut: ['University of Nebraska–Lincoln · The horse\'s digestive system', 'https://extensionpubs.unl.edu/publication/g1875/2008/html/view'],
  okAzteca: ['Oklahoma State University · Breeds of Livestock: Azteca', 'https://breeds.okstate.edu/horses/azteca-horses.html'],
  ufPre: ['University of Florida IFAS · El caballo Pura Raza Española', 'https://journals.flvc.org/edis/article/download/119507/117440/176667'],
  hiHeights: ['Horse Illustrated · Horse breeds and height explained', 'https://www.horseillustrated.com/horse-breeds-horse-height-explained'],
  aspcaBreeds: ['ASPCA · Six horse breeds you should know', 'https://www.aspca.org/news/six-horse-breeds-you-should-know'],
  shetland: ['Shetland Pony Stud-Book Society · Breed standard', 'https://www.shetlandponystudbooksociety.co.uk/?p=238'],
  disciplines: ['University of Minnesota · Horse disciplines', 'https://pressbooks.umn.edu/largeanimalclinicalskills/chapter/horse-disciplines'],
  fei: ['FEI · Jumping, Dressage and Eventing', 'https://inside.fei.org/node/8176705'],
  unesco: ['UNESCO · Charrería, equestrian tradition in Mexico (2016)', 'https://ich.unesco.org/en/RL/01108'],
  usuSnaffle: ['Utah State University Extension · Bitting the horse: snaffles', 'https://extension.usu.edu/equine/research/bitting-the-horse-snaffles'],
  msuBits: ['Michigan State University Extension · Understanding bits and bridles', 'https://www.canr.msu.edu/news/understanding_bits_bridles'],
  rutgers: ['Rutgers Equine Science Center · Saddling and bridling horses safely', 'https://esc.rutgers.edu/fact_sheet/saddling-and-bridling-horses-safely/'],
}
const src = (...keys) => keys.map((k) => ({ title: S[k][0], url: S[k][1] }))

export const POSTS = [
  {
    id: 'breeds', offer: 'trial', category: 'breeds', live: true, date: '2026-12-18', chart: 'razas',
    photo: { src: '/img/club/paddock-herd.webp', w: 1002, h: 668, alt: 'paddock' },
    // STEP-93: generated illustration (labelled "Ilustración" on the page)
    cover: { src: '/img/blog/cover-razas-2400.webp', small: '/img/blog/cover-razas-1200.webp', w: 2400, h: 1350, alt: 'coverBreeds', position: '50% 72%' },
    sources: src('okAzteca', 'ufPre', 'hiHeights', 'aspcaBreeds', 'shetland'),
    es: { slug: 'razas-de-caballos', file: 'razas-de-caballos.es.md', label: 'Razas de caballos', title: 'Razas de caballos y sus tamaños',
      lead: 'Cuarto de Milla, Azteca, Árabe, Pura Sangre y ponis: cómo se mide un caballo y en qué se distingue cada raza.',
      description: 'Conoce las razas de caballos más comunes en México, cómo se mide la alzada en centímetros y qué raza conviene para aprender a montar en la Riviera Maya.' },
    en: { slug: 'horse-breeds', file: 'razas-de-caballos.en.md', label: 'Horse breeds', title: 'Horse breeds and their sizes',
      lead: 'Quarter Horse, Azteca, Arabian, Thoroughbred and ponies: how a horse is measured and what sets each breed apart.',
      description: 'Meet the horse breeds you see most in Mexico, learn how height is measured in centimetres and hands, and find out which breed suits someone learning to ride.' },
  },
  {
    id: 'feeding', offer: 'boarding', category: 'care', live: true, date: '2026-12-18',
    photo: { src: '/img/club/mare-foal.webp', w: 824, h: 1080, alt: 'mareFoal', position: '50% 60%' },
    cover: { src: '/img/blog/cover-alimentacion-2400.webp', small: '/img/blog/cover-alimentacion-1200.webp', w: 2400, h: 1350, alt: 'coverFeeding', position: '62% 45%' },
    sources: src('osuGut', 'bhsGut', 'ufUlcers', 'unlGut', 'umnColic'),
    es: { slug: 'alimentacion-del-caballo', file: 'alimentacion-del-caballo.es.md', label: 'Alimentación', title: 'Alimentación: por qué 7 veces al día',
      lead: 'Un estómago pequeño que produce ácido sin parar: por qué en el club repartimos la comida en 7 raciones al día.',
      description: 'Por qué nuestros caballos comen 7 veces al día: cómo funciona su estómago, cuánto forraje y agua necesitan y qué señales indican que algo no va bien.' },
    en: { slug: 'feeding-horses', file: 'alimentacion-del-caballo.en.md', label: 'Feeding', title: 'Feeding horses: why 7 meals a day',
      lead: 'A small stomach that makes acid non-stop: why we split our horses\' food into 7 meals a day.',
      description: 'Why our horses eat 7 times a day: how a horse\'s stomach works, how much forage and water it needs, and the signs that tell you something is wrong.' },
  },
  {
    id: 'riding', offer: 'trial', category: 'riding', live: true, date: '2026-12-18',
    photo: { src: '/img/gallery/jump-sunset.webp', w: 2000, h: 1091, alt: 'jumpSunset', position: '37% 40%' },
    figures: [{ id: 'saddles', before: 3 }],
    cover: { src: '/img/blog/cover-estilos-2400.webp', small: '/img/blog/cover-estilos-1200.webp', w: 2400, h: 1350, alt: 'coverRiding', position: '45% 50%' },
    sources: src('disciplines', 'fei', 'unesco'),
    es: { slug: 'estilos-de-monta', file: 'estilos-de-monta.es.md', label: 'Estilos de monta', title: 'Monta inglesa, doma y vaquera',
      lead: 'Salto, adiestramiento, concurso completo, monta vaquera, charrería y doma vaquera: de dónde viene cada estilo y en qué se diferencia.',
      description: 'Qué diferencia hay entre la monta inglesa, la vaquera, la charrería y la doma vaquera, qué son el salto y el adiestramiento, y qué estilo se aprende en el club.' },
    en: { slug: 'riding-styles', file: 'estilos-de-monta.en.md', label: 'Riding styles', title: 'English riding, dressage and western',
      lead: 'Show jumping, dressage, eventing, western, charrería and doma vaquera: where each style comes from and how they differ.',
      description: 'How English riding differs from western, charrería and doma vaquera, what show jumping, dressage and eventing involve, and which style we teach at the club.' },
  },
  {
    id: 'tack', offer: 'trial', category: 'tack', live: true, date: '2026-12-18',
    photo: { src: '/img/club/rider-buckskin.webp', w: 451, h: 673, alt: 'rider', position: '50% 30%' },
    figures: [{ id: 'tack', before: 1 }, { id: 'bits', before: 3 }],
    cover: { src: '/img/blog/cover-equipo-2400.webp', small: '/img/blog/cover-equipo-1200.webp', w: 2400, h: 1350, alt: 'coverTack', position: '50% 45%' },
    sources: src('usuSnaffle', 'msuBits', 'rutgers', 'disciplines'),
    es: { slug: 'equipo-del-caballo', file: 'equipo-del-caballo.es.md', label: 'Equipo del caballo', title: 'Equipo del caballo: guía básica',
      lead: 'Jáquima, brida, filete, silla, cincha y protectores: para qué sirve cada pieza del equipo, de la cabeza a las patas.',
      description: 'Guía del equipo del caballo de la cabeza a las patas: brida, bocado de filete o de palanca, tipos de silla inglesa, cincha, protectores y el equipo del jinete.' },
    en: { slug: 'horse-tack', file: 'equipo-del-caballo.en.md', label: 'Horse tack', title: 'Horse tack: a beginner\'s guide',
      lead: 'Halter, bridle, snaffle, saddle, girth and boots: what each piece of tack is for, from head to hoof.',
      description: 'A head-to-hoof guide to horse tack: the bridle, snaffle and curb bits, types of English saddle, the girth, leg protection and what the rider needs to wear.' },
  },
  {
    id: 'colic', offer: 'boarding', category: 'health', live: false, date: '2026-12-18',
    photo: { src: '/img/club/horse-fence.webp', w: 504, h: 678, alt: 'fence', position: '50% 30%' },
    figures: [{ id: 'colicSigns', before: 3 }],
    cover: { src: '/img/blog/cover-colicos-2400.webp', small: '/img/blog/cover-colicos-1200.webp', w: 2400, h: 1350, alt: 'coverColic', position: '50% 40%' },
    sources: src('ufColic', 'ucdColic', 'umnColic', 'vitals', 'psuVitals'),
    es: { slug: 'colicos-en-caballos', file: 'colicos-en-caballos.es.md', label: 'Cólicos', title: 'Cólicos en caballos: qué hacer',
      lead: 'Cómo reconocer un cólico, qué hacer mientras llega el veterinario y cómo bajar el riesgo.',
      description: 'Cómo reconocer un cólico en tu caballo, qué hacer y qué no hacer mientras llega el veterinario, sus signos vitales normales y cómo prevenirlo con buen manejo.' },
    en: { slug: 'colic-in-horses', file: 'colicos-en-caballos.en.md', label: 'Colic', title: 'Colic in horses: what to do',
      lead: 'How to recognise colic, what to do while you wait for the vet, and how to lower the risk.',
      description: 'How to recognise colic in your horse, what to do and avoid while the vet is on the way, normal vital signs, and how good management lowers the risk of colic.' },
  },
  {
    id: 'heat', offer: 'boarding', category: 'health', live: false, date: '2026-12-18',
    photo: { src: '/img/club/horse-grazing.webp', w: 808, h: 1080, alt: 'grazing', position: '50% 55%' },
    cover: { src: '/img/blog/cover-calor-2400.webp', small: '/img/blog/cover-calor-1200.webp', w: 2400, h: 1350, alt: 'coverHeat', position: '50% 40%' },
    sources: src('ufHeat', 'ufAnhidrosis', 'vitals'),
    es: { slug: 'caballos-y-calor', file: 'caballos-y-calor.es.md', label: 'Caballos y calor', title: 'El caballo y el calor del Caribe',
      lead: 'Calor y humedad: cómo se enfría un caballo, qué es la anhidrosis y cómo enfriarlo si se acalora.',
      description: 'Cómo cuidar a un caballo en el calor húmedo de la Riviera Maya: señales de estrés por calor, qué es la anhidrosis y cómo enfriar rápido a un caballo acalorado.' },
    en: { slug: 'horses-in-the-heat', file: 'caballos-y-calor.en.md', label: 'Horses and heat', title: 'Horses and the Caribbean heat',
      lead: 'Heat and humidity: how a horse cools down, what anhidrosis is and how to cool an overheated horse.',
      description: 'Caring for a horse in the humid heat of the Riviera Maya: the signs of heat stress, what anhidrosis is, and how to cool down an overheated horse quickly.' },
  },
]

export const LIVE_POSTS = POSTS.filter((p) => p.live)
export const learnIndexPath = (lang) => (lang === 'es' ? '/blog' : '/en/blog')
export const postPath = (post, lang) => `${learnIndexPath(lang)}/${post[lang].slug}`
