import fs from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { loadEnv } from 'vite'
import sharp from 'sharp'
import { publicRoutes, pages, homePath } from '../src/site/routes.js'
import { POSTS } from '../src/site/learn/posts.js'
import { CONTACT } from '../src/site/content.js'
import { render, publicData, source, stockNum, unitPrice, shopPhoto } from '../node_modules/.site-ssr/entry-server.js'

const HTML_LANG = { es: 'es-MX', en: 'en', fr: 'fr', ru: 'ru' }
const OG_LOCALE = { es: 'es_MX', en: 'en_US', fr: 'fr_FR', ru: 'ru_RU' }
const env = loadEnv('production', process.cwd(), '')
const demo = 'https://hipico-riviera-maya.vercel.app'
const origin = new URL(env.SITE_URL || demo).origin
const index = Boolean(env.SITE_URL && env.SITE_INDEX === '1' && origin !== demo)
const lastmod = new Date().toISOString().slice(0, 10)
const absolute = path => new URL(path, origin).href
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c')
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const write = async (file, value) => {
  await fs.mkdir(dirname(file), { recursive: true })
  await fs.writeFile(file, value)
}

// Vercel builds in a fresh directory. The running deployment is a second cache
// when the local build cache is cold. Never mix sample data with a live project.
const cache = 'node_modules/.cache/club-public.json'
async function snapshot() {
  const valid = d => d?.site?.staff?.length && d.site.horses?.length && d.site.prices &&
    Array.isArray(d.shop?.products) && Array.isArray(d.fre?.items)
  try {
    const data = await publicData()
    if (!valid(data)) throw new Error('Incomplete club snapshot')
    return data
  } catch (err) {
    console.warn('[site] Refresh failed, trying last successful snapshot.', err.message)
    const copies = [() => fs.readFile(cache, 'utf8')]
    if (source !== 'demo') copies.push(async () => {
      const response = await fetch(absolute('/public-data.json'), { signal: AbortSignal.timeout(12000) })
      if (!response.ok) throw new Error(String(response.status))
      return response.text()
    })
    for (const read of copies) {
      try {
        const copy = JSON.parse(await read())
        if (copy.source === source && valid(copy.data)) return copy.data
      } catch { /* no usable copy at this location */ }
    }
    throw new Error('No valid public snapshot. Keep the previous deployment.')
  }
}

const data = await snapshot()
const copy = json({ source, data })
await write('dist/public-data.json', copy)
const shell = await fs.readFile('dist/client.html', 'utf8')
const fonts = (await fs.readdir('dist/assets')).filter(f => /^(archivo|hanken-grotesk)-latin-.*\.woff2$/.test(f))
  .map(f => '<link rel="preload" href="/assets/' + f + '" as="font" type="font/woff2" crossorigin>').join('\n')
await fs.mkdir('dist/media', { recursive: true })

// Only produce variants of local files that are present in the public build.
data.images = {}
const paths = new Set()
for (const route of publicRoutes.filter(r => r.lang === 'es')) {
  for (const [, src] of render(route.path, route.lang, data).matchAll(/<img [^>]*?src="(\/(?:img|video)\/[^"]+\.webp)"/g)) paths.add(src)
}
for (const src of paths) {
  const file = resolve('dist' + src)
  if (!file.startsWith(resolve('dist') + '/') || !await fs.stat(file).catch(() => false)) continue
  const image = sharp(file)
  const { width, height } = await image.metadata()
  const small = src.startsWith('/video/hero-') ? 768 : 400
  if (width <= small || src === '/img/shop/hero.webp') continue
  const buffer = await image.resize(small).webp({ quality: 82 }).toBuffer()
  const url = '/media/' + createHash('sha256').update(buffer).digest('hex').slice(0, 16) + '.webp'
  await write('dist' + url, buffer)
  data.images[src] = { width, height, srcSet: url + ' ' + small + 'w, ' + src + ' ' + width + 'w' }
}

function structured(route) {
  const { page, lang, path } = route
  const url = absolute(path)
  const club = {
    '@type': 'SportsActivityLocation', '@id': origin + '/#club', name: 'Hípico Riviera Maya',
    url: absolute(homePath(lang)), telephone: CONTACT.phone, email: CONTACT.email,
    address: CONTACT.address, logo: absolute('/logo-green.png'),
    image: [absolute(pages[0].image), absolute('/img/club/horse-blaze.webp')],
    sameAs: [CONTACT.instagram, CONTACT.facebook].filter(Boolean),
    ...(CONTACT.hours && { openingHours: CONTACT.hours }),
    ...(CONTACT.geo && { geo: { '@type': 'GeoCoordinates', ...CONTACT.geo } }),
  }
  const graph = [club]
  if (page.key === 'home') {
    for (const person of data.site.staff) {
      if (!['owner', 'instructor'].includes(person.role) && !person.photo) continue
      graph.push({ '@type': 'Person', name: person.name, worksFor: { '@id': club['@id'] },
        jobTitle: (lang === 'es' ? person.titleEs : person.titleEn) || undefined,
        image: person.photo ? absolute(person.photo) : undefined })
    }
  } else {
    const parent = page.parent && pages.find(p => p.key === page.parent)
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [pages[0][lang], ...(parent ? [parent[lang]] : []), route].map((r, i) =>
      ({ '@type': 'ListItem', position: i + 1, name: r.label, item: absolute(r.path) })) })
  }
  const post = page.post && POSTS.find(p => p.id === page.post)
  if (post) graph.push({ '@type': 'Article', headline: post[lang].title, description: route.description, inLanguage: HTML_LANG[lang],
    image: absolute((post.cover || post.photo).src), datePublished: post.date, dateModified: post.date, mainEntityOfPage: url,
    author: { '@id': club['@id'] }, publisher: { '@id': club['@id'] }, citation: post.sources.map(s => s.url) })
  if (page.key === 'shop' && data.shop.on) {
    for (const p of data.shop.products) {
      const variant = p.variants?.find(v => stockNum(v) > 0)
      if (!variant || !unitPrice(p, variant) || p.active === false) continue
      const productUrl = url + '?p=' + encodeURIComponent(p.slug)
      graph.push({ '@type': 'Product', name: [p.name, p.colorName].filter(Boolean).join(' '), url: productUrl,
        image: p.photos?.map(photo => absolute(shopPhoto(photo))),
        description: (lang === 'es' ? p.descriptionEs : p.descriptionEn) || undefined,
        offers: { '@type': 'Offer', url: productUrl, priceCurrency: 'MXN', price: unitPrice(p, variant),
          availability: 'https://schema.org/InStock', seller: { '@id': club['@id'] } } })
    }
  }
  if (route.faq?.length) graph.push({ '@type': 'FAQPage', mainEntity: route.faq.map(({ question, answer }) =>
    ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })) })
  return json({ '@context': 'https://schema.org', '@graph': graph })
}

const alternates = page => Object.entries({ 'es-MX': page.es.path, en: page.en.path, fr: page.fr.path, ru: page.ru.path, 'x-default': page.es.path })
const heads = {}
const sitemap = []
for (const route of publicRoutes) {
  const { page, title, description, lang, path } = route
  const url = absolute(path)
  const image = '/media/' + page.key + '-' + lang + '.jpg'
  await sharp('dist' + page.image).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 87 }).toFile('dist' + image)
  const meta = {
    description, robots: index ? 'index, follow' : 'noindex, nofollow',
    'og:type': 'website', 'og:title': title, 'og:description': description, 'og:url': url,
    'og:locale': OG_LOCALE[lang], 'og:image': absolute(image),
    'og:image:width': 1200, 'og:image:height': 630,
    'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': absolute(image),
  }
  const links = alternates(page).map(([code, target]) => 'rel="alternate" hreflang="' + code + '" href="' + escape(absolute(target)) + '"')
  heads[path] = [
    '<title data-seo>' + escape(title) + '</title>',
    ...Object.entries(meta).map(([key, value]) => '<meta data-seo ' + (key.startsWith('og:') ? 'property' : 'name') + '="' + key + '" content="' + escape(value) + '">'),
    '<link data-seo rel="canonical" href="' + escape(url) + '">',
    ...links.map(attrs => '<link data-seo ' + attrs + '>'),
    '<script data-seo type="application/ld+json">' + structured(route) + '</script>',
  ].join('\n')
  sitemap.push('<url><loc>' + escape(url) + '</loc><lastmod>' + lastmod + '</lastmod>' + links.map(attrs => '<xhtml:link ' + attrs + '/>').join('') + '</url>')
}

// STEP-96: Search Console's verification tag, from Vercel (or verify by DNS and leave it empty).
const gsc = (process.env.VITE_GSC_VERIFICATION || '').trim()
const verify = gsc ? '<meta name="google-site-verification" content="' + escape(gsc) + '">' : ''
function documentFor(path, lang, head, payload) {
  const html = render(path, lang, data)
  if (html.includes('<!--$!')) throw new Error('Incomplete server render for ' + path)
  const preload = html.match(/^(?:<link [^>]+>)+/)?.[0] || ''
  return shell.replace('<html lang="es">', '<html lang="' + HTML_LANG[lang] + '">')
    .replace(/<!--page-head-->[\s\S]*?<!--\/page-head-->/, () => [head, verify, fonts, preload].filter(Boolean).join('\n'))
    .replace('<div id="root"></div>', () => '<div id="root">' + html.slice(preload.length) + '</div>' + payload)
}
const payload = '<script id="public-data" type="application/json">' + json(data) + '</script>' +
  '<script id="page-heads" type="application/json">' + json(heads) + '</script>'
for (const { path, lang } of publicRoutes) {
  await write('dist' + (path === '/' ? '' : path) + '/index.html', documentFor(path, lang, heads[path], payload))
  console.log('[site] rendered', path)
}
await write('dist/404.html', documentFor('/404', 'es', '<title>404 · Hípico Riviera Maya</title><meta name="robots" content="noindex">', ''))
await write('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + sitemap.join('\n') + '\n</urlset>\n')
await write('dist/robots.txt', 'User-agent: *\n' + (index ? 'Allow: /\n' : 'Disallow: /\n') + 'Sitemap: ' + absolute('/sitemap.xml') + '\n')
await write(cache, copy)
