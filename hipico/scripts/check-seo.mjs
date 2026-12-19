import fs from 'node:fs/promises'
import { parse } from 'parse5'
import sharp from 'sharp'
import { publicRoutes, OLD_PAGES, legacyTarget } from '../src/site/routes.js'

const read = path => fs.readFile(path, 'utf8')
const sitemap = await read('dist/sitemap.xml')
const robots = await read('dist/robots.txt')
const redirects = JSON.parse(await read('vercel.json')).redirects
const titles = new Set()
const descriptions = new Set()
const errors = []
const content = node => node?.value ?? node?.childNodes?.map(content).join('') ?? ''
const attr = (node, name) => node?.attrs?.find(a => a.name === name)?.value
function* walk(node) {
  if (node.tagName) yield node
  for (const child of node.childNodes || []) yield* walk(child)
}

for (const { path, page, lang, title, description } of publicRoutes) {
  const html = await read('dist' + (path === '/' ? '' : path) + '/index.html')
  const nodes = [...walk(parse(html))]
  const all = tag => nodes.filter(n => n.tagName === tag)
  const check = (ok, label) => { if (!ok) errors.push(path + ' — ' + label) }
  const meta = key => attr(all('meta').find(n => [attr(n, 'name'), attr(n, 'property')].includes(key)), 'content')
  const links = rel => all('link').filter(n => attr(n, 'rel') === rel)
  check(attr(all('html')[0], 'lang') === ({ es: 'es-MX', en: 'en', fr: 'fr', ru: 'ru' })[lang], 'language')
  check(all('title').length === 1 && content(all('title')[0]) === title && title.length <= 60 && title.endsWith('· Hípico Riviera Maya'), 'title')
  check(!titles.has(title), 'duplicate title')
  titles.add(title)
  check(meta('description') === description && description.length >= 140 && description.length <= 160 && !descriptions.has(description), 'description')
  descriptions.add(description)
  check(all('h1').length === 1 && content(all('h1')[0]).trim(), 'h1')
  let level = 0
  for (const h of nodes.filter(n => /^h[1-6]$/.test(n.tagName))) {
    const next = Number(h.tagName[1])
    check(next <= level + 1, 'heading order ' + h.tagName)
    level = next
  }
  for (const img of all('img')) {
    check(attr(img, 'alt')?.trim(), 'missing alt ' + attr(img, 'src'))
    check(Number(attr(img, 'width')) > 0 && Number(attr(img, 'height')) > 0, 'missing image size ' + attr(img, 'src'))
  }
  check(all('img').some(n => attr(n, 'fetchpriority') === 'high'), 'missing priority image')
  const canonical = attr(links('canonical')[0], 'href')
  const url = new URL(canonical)
  check(links('canonical').length === 1 && url.pathname === path && url.href === url.origin + path, 'canonical')
  const entry = sitemap.split('<url>').find(s => s.includes('<loc>' + canonical + '</loc>'))
  check(entry && /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(entry), 'sitemap entry')
  for (const [key, locale] of [['es-MX', 'es'], ['en', 'en'], ['fr', 'fr'], ['ru', 'ru'], ['x-default', 'es']]) {
    const href = url.origin + page[locale].path
    check(links('alternate').some(n => attr(n, 'hreflang') === key && attr(n, 'href') === href), 'alternate ' + key)
    check(entry?.includes('hreflang="' + key + '" href="' + href + '"'), 'sitemap ' + key)
  }
  check(meta('og:url') === canonical && meta('og:title') === title && meta('twitter:title') === title && meta('og:image') === meta('twitter:image'), 'social metadata')
  const { width, height } = await sharp('dist' + new URL(meta('og:image')).pathname).metadata()
  check(width === 1200 && height === 630, 'share image size')
  const graph = all('script').filter(n => attr(n, 'type') === 'application/ld+json').flatMap(n => JSON.parse(content(n))['@graph'])
  const types = graph.map(n => n['@type'])
  check(types.includes('SportsActivityLocation') && types.includes(page.key === 'home' ? 'Person' : 'BreadcrumbList'), 'structured data')
  check(meta('robots') === (robots.includes('Disallow: /') ? 'noindex, nofollow' : 'index, follow'), 'index switch')
  if (url.hostname === 'hipico-riviera-maya.vercel.app') check(robots.includes('Disallow: /'), 'demo indexing')
  console.log(path, title, description.length, 'characters,', all('img').length, 'images,', [...new Set(types)].join(', '))
}
for (const [lang, old] of Object.entries(OLD_PAGES)) {
  for (const [slug, key] of Object.entries(old)) {
    const source = (lang === 'es' ? '/' : '/en/') + slug
    const destination = legacyTarget(key, lang)
    if (!redirects.some(r => r.source === source && r.destination === destination && r.statusCode === (key === 'community' ? 307 : 301))) errors.push('Missing redirect ' + source)
  }
}
if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
}
