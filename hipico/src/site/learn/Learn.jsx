import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { marked } from 'marked'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { waLink } from '../../components/ui.jsx'
import { SiteIcon } from '../../components/site/Icons.jsx'
import { CLASS_PRICES } from '../../data/prices.js'
import { SERVICE_PHOTOS } from '../content.js'
import { ServiceSheet } from '../ServiceSheet.jsx'
import { routeFor, homePath, sectionId } from '../routes.js'
import { CATEGORIES, LIVE_POSTS, POSTS, learnIndexPath, postPath } from './posts.js'
import { BreedChart } from './BreedChart.jsx'

// STEP-89B: the blog, with the Eco Tours structure. Bodies are markdown in content/aprende;
// [[chart:razas]] on its own line places the breed chart; the club card goes before the second section.
const BODIES = import.meta.glob('../../../content/aprende/*.md', { query: '?raw', import: 'default', eager: true })
const body = (file) => BODIES[`../../../content/aprende/${file}`] || ''
const CHARTS = { razas: BreedChart }
// STEP-93: generated illustrations placed inside posts, before the post's n-th section (posts.js `figures`).
const FIGURES = {
  tack: { src: '/img/blog/tack-diagram-1600.webp', small: '/img/blog/tack-diagram-900.webp', w: 1600, h: 1067 },
  bits: { src: '/img/blog/bits-1440.webp', small: '/img/blog/bits-800.webp', w: 1440, h: 960 },
  saddles: { src: '/img/blog/saddles-1440.webp', small: '/img/blog/saddles-800.webp', w: 1440, h: 960 },
  colicSigns: { src: '/img/blog/colic-signs-1440.webp', small: '/img/blog/colic-signs-800.webp', w: 1440, h: 960 },
  hayNet: { src: '/img/blog/hay-net-1440.webp', small: '/img/blog/hay-net-800.webp', w: 1440, h: 960 },
}
// The numbered points on the tack illustration (% of width, % of height).
const TACK_POINTS = [
  ['bridle', 79, 15], ['noseband', 84.5, 28], ['bit', 82.5, 35], ['reins', 70, 44], ['breastplate', 60.5, 38],
  ['saddle', 46, 27], ['pad', 39, 40], ['stirrup', 48.5, 53], ['girth', 54, 58], ['boots', 55, 81], ['bellBoots', 62.5, 90],
]

function TackDiagram() {
  const { t } = useI18n()
  const [on, setOn] = useState(null)
  const f = FIGURES.tack
  const fig = useRef(null)
  useEffect(() => { // STEP-97B: a tap keeps the part chosen until a tap outside the figure
    if (on == null) return undefined
    const away = (e) => { if (!fig.current?.contains(e.target)) setOn(null) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [on])
  return (
    <figure className="lfig ltack" ref={fig}>
      <div className="ltack__pic">
        <img src={f.src} srcSet={`${f.small} 900w, ${f.src} 1600w`} sizes="(min-width: 760px) 720px, 100vw" width={f.w} height={f.h} loading="lazy" alt={t('site.alt.tackDiagram')} />
        {TACK_POINTS.map(([key, x, y], i) => (
          <button key={key} type="button" className={`ltack__dot ${on === i ? 'is-on' : ''}`} style={{ left: `${x}%`, top: `${y}%` }}
            aria-label={`${i + 1}. ${t('learn.tack.' + key)}`} aria-pressed={on === i}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOn(i) }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setOn(null) }}
            onFocus={() => setOn(i)} onClick={() => setOn(i)}>{i + 1}</button>
        ))}
        {on != null && (() => { // STEP-97: the part's name on the picture, beside its dot, on the side with room
          const [key, x, y] = TACK_POINTS[on]
          return <span className={`ltack__tag ltack__tag--${x > 55 ? 'left' : 'right'}`} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true">{t('learn.tack.' + key)}</span>
        })()}
      </div>
      <ol className="ltack__legend">
        {TACK_POINTS.map(([key], i) => (
          <li key={key} className={on === i ? 'is-on' : ''} onClick={() => setOn(i)}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOn(i) }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setOn(null) }}>
            <span className="ltack__n">{i + 1}</span><span className="ltack__name">{t('learn.tack.' + key)}</span>
          </li>
        ))}
      </ol>
      <figcaption>{t('learn.fig.tack')} · {t('learn.illustration')}</figcaption>
    </figure>
  )
}

function Figure({ id }) {
  const { t } = useI18n()
  if (id === 'tack') return <TackDiagram />
  const f = FIGURES[id]
  if (!f) return null
  return (
    <figure className="lfig">
      <img src={f.src} srcSet={`${f.small} 800w, ${f.src} 1440w`} sizes="(min-width: 760px) 720px, 100vw" width={f.w} height={f.h} loading="lazy" alt={t('site.alt.fig_' + id)} />
      <figcaption>{t('learn.fig.' + id)} · {t('learn.illustration')}</figcaption>
    </figure>
  )
}
const words = (text) => text.split(/\s+/).filter(Boolean).length
const slugify = (text) => text.replace(/<[^>]+>/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

function PostCard({ post, lang, heading: H = 'h3', wide }) {
  const { t } = useI18n()
  const m = post[lang]
  return (
    <Link className={`lcard ${wide ? 'lcard--wide' : ''}`} to={postPath(post, lang)}>
      <span className="lcard__ph">{post.cover
        ? <img src={post.cover.small} width={1200} height={Math.round(1200 * post.cover.h / post.cover.w)} loading="lazy" alt={t('site.alt.' + post.cover.alt)} style={{ objectPosition: post.cover.position }} />
        : <img src={post.photo.src} width={post.photo.w} height={post.photo.h} loading="lazy" alt={t('site.alt.' + post.photo.alt)} style={{ objectPosition: post.photo.position || '50% 50%' }} />}</span>
      <span className="lcard__body">
        <span className="spill">{CATEGORIES[post.category][lang]}</span>
        <H className="lcard__title">{m.title}</H>
        <span className="lcard__lead">{m.lead}</span>
        <span className="lcard__meta">{t('learn.minRead', { n: Math.max(1, Math.round(words(body(m.file)) / 200)) })}</span>
        <span className="lcard__go">{t('learn.read')} <span aria-hidden="true">→</span></span>
      </span>
    </Link>
  )
}

export function LearnIndex() {
  const { t, lang } = useI18n()
  const [cat, setCat] = useState('all')
  const posts = [...LIVE_POSTS].sort((a, b) => b.date.localeCompare(a.date))
  const [latest, ...rest] = posts
  const cats = Object.keys(CATEGORIES).filter((c) => posts.some((p) => p.category === c))
  const shown = (cat === 'all' ? rest : posts).filter((p) => cat === 'all' || p.category === cat)
  return (
    <div className="scontainer learn">
      {latest && cat === 'all' && (
        <section className="learn__latest" aria-labelledby="learn-latest">
          <h2 id="learn-latest" className="learn__kicker">{t('learn.latest')}</h2>
          <PostCard post={latest} lang={lang} wide />
        </section>
      )}
      <section aria-labelledby="learn-topics">
        <h2 id="learn-topics" className="learn__section">{t('learn.topics')}</h2>
        <div className="learn__filters" role="group" aria-label={t('learn.filter')}>
          {['all', ...cats].map((c) => (
            <button key={c} type="button" className={`learn__filter ${cat === c ? 'is-on' : ''}`} aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c === 'all' ? t('learn.all') : CATEGORIES[c][lang]}
            </button>
          ))}
        </div>
        <div className="learn__grid">{shown.map((p) => <PostCard key={p.id} post={p} lang={lang} />)}</div>
      </section>
    </div>
  )
}

/** STEP-95: "En el club" at the end of a post: a row of the club's offers (this post's first), sliding on small screens. */
function ClubOffers({ first, onTrial }) {
  const { t, fmtMoney, lang } = useI18n()
  const row = useRef(null)
  const offers = [
    { key: 'trial', photo: SERVICE_PHOTOS.classes, price: CLASS_PRICES.trial, action: onTrial },
    { key: 'boarding', photo: SERVICE_PHOTOS.boarding, href: waLink(t('site.wa.boarding')) },
    { key: 'rent', photo: SERVICE_PHOTOS.rent, href: waLink(t('site.wa.rent')) },
    { key: 'packs', photo: SERVICE_PHOTOS.early, href: `${homePath(lang)}#${sectionId('classes', lang)}` },
  ].sort((a, b) => (b.key === first) - (a.key === first))
  const slide = (dir) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <section className="loffers" aria-labelledby="loffers-title">
      <div className="loffers__head">
        <h2 id="loffers-title" className="learn__section">{t('learn.offers')}</h2>
        <div className="loffers__arrows">
          <button type="button" onClick={() => slide(-1)} aria-label={t('site.gallery.prev')}><SiteIcon name="arrowRight" size={18} /></button>
          <button type="button" onClick={() => slide(1)} aria-label={t('site.gallery.next')}><SiteIcon name="arrowRight" size={18} /></button>
        </div>
      </div>
      <div className="loffers__row" ref={row}>
        {offers.map((o) => {
          const body = <>
            <span className="loffers__ph"><img src={o.photo.src} width={o.photo.w} height={o.photo.h} loading="lazy" alt={t('site.alt.' + o.photo.alt)} style={{ objectPosition: o.photo.position || '50% 50%' }} /></span>
            <span className="loffers__copy">
              <strong>{t(`learn.offer.${o.key}.title`)}</strong>
              <span>{t(`learn.offer.${o.key}.text`)}</span>
              {o.price > 0 && <b>{fmtMoney(o.price)}</b>}
              <em>{t(`learn.offer.${o.key}.cta`)} <span aria-hidden="true">→</span></em>
            </span>
          </>
          return o.action
            ? <button key={o.key} type="button" className="loffers__card" onClick={o.action}>{body}</button>
            : <a key={o.key} className="loffers__card" href={o.href} {...(o.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{body}</a>
        })}
      </div>
    </section>
  )
}

/** The club's offer for this post: the trial lesson, or the pensión for care and health posts. */
function ClubCard({ kind, end, onTrial }) {
  const { t, fmtMoney } = useI18n()
  const trial = kind === 'trial'
  const photo = trial ? SERVICE_PHOTOS.classes : SERVICE_PHOTOS.boarding
  const Title = end ? 'h2' : 'strong'
  return (
    <aside className={`lclub ${end ? 'lclub--end' : ''}`} aria-label={t('learn.atClub')}>
      <span className="lclub__ph"><img src={photo.src} width={photo.w} height={photo.h} loading="lazy" alt={t('site.alt.' + photo.alt)}
        style={{ objectPosition: photo.position || '50% 50%' }} /></span>
      <span className="lclub__copy">
        <span className="learn__kicker">{t('learn.atClub')}</span>
        <Title className="lclub__title">{t(trial ? 'learn.trialTitle' : 'learn.boardingTitle')}</Title>
        <span className="lclub__text">{t(trial ? 'learn.trialText' : 'learn.boardingText')}</span>
        {trial && CLASS_PRICES.trial > 0 && <span className="lclub__price">{fmtMoney(CLASS_PRICES.trial)}</span>}
        {trial
          ? <button type="button" className="sbtn sbtn--deep" onClick={onTrial}><span className="sbtn__in">{t('learn.trialCta')}</span></button>
          : <a className="sbtn sbtn--deep" href={waLink(t('site.wa.boarding'))} target="_blank" rel="noopener noreferrer"><span className="sbtn__in"><SiteIcon name="whatsapp" size={18} />{t('learn.boardingCta')}</span></a>}
      </span>
    </aside>
  )
}

export function LearnPost() {
  const { t, lang, fmtDate } = useI18n()
  const { pathname } = useLocation()
  const post = POSTS.find((p) => p.id === routeFor(pathname)?.page.post)
  const [booking, setBooking] = useState(false)
  const [origin, setOrigin] = useState('')
  const [copied, setCopied] = useState(false)
  const [current, setCurrent] = useState(null)
  const bar = useRef(null)
  const reading = useRef(null)
  const tocRef = useRef(null)
  const { parts, toc, minutes } = useMemo(() => {
    if (!post) return { parts: [], toc: [] }
    const md = body(post[lang].file)
    const toc = []
    let n = 0
    let html = marked.parse(md)
      .replace(/<p>\[\[chart:(\w+)\]\]<\/p>/g, '§chart:$1§')
      .replace(/<table>[\s\S]*?<\/table>/g, (table) => `<div class="lpost__table" tabindex="0" role="region" aria-label="${t('learn.table')}">${table}</div>`)
      .replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_, depth, text) => {
        const stem = slugify(text) || 'section'
        let id = stem
        for (let i = 2; toc.some(h => h.id === id); i++) id = stem + '-' + i
        toc.push({ id, depth: Number(depth), text: text.replace(/<[^>]+>/g, '') })
        return `<h${depth} id="${id}">${text}</h${depth}>`
      })
      .replace(/<h2 /g, (m) => {
        n += 1
        const figs = (post.figures || []).filter((f) => f.before === n).map((f) => `§fig:${f.id}§`).join('')
        return figs + (n === 2 ? '§offer§' : '') + m
      })
    if (n < 2) html = html.replace('</p>', '</p>§offer§')
    return { parts: html.split(/§([\w:]+)§/), toc, minutes: Math.max(1, Math.round(words(md) / 200)) }
  }, [post, lang, t])
  useEffect(() => {
    setOrigin(window.location.origin)
    if (tocRef.current) tocRef.current.open = window.matchMedia('(min-width: 1040px)').matches
    let frame = 0
    const update = () => {
      frame = 0
      const el = reading.current
      if (!el || !bar.current) return
      const end = el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight
      bar.current.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / Math.max(end, 1)))})`
      // STEP-91: the section being read = the last heading past 30% of the screen
      const heads = el.querySelectorAll('.prose h2[id], .prose h3[id]')
      let id = null
      for (const h of heads) if (h.getBoundingClientRect().top < window.innerHeight * 0.3) id = h.id
      setCurrent(id)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    update()
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame) }
  }, [pathname])
  if (!post) return null
  const m = post[lang]
  const url = origin + pathname
  const related = LIVE_POSTS.filter((p) => p.id !== post.id)
    .sort((a, b) => (b.category === post.category) - (a.category === post.category)).slice(0, 3)
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true) } catch { setCopied(false) }
  }
  const cat = CATEGORIES[post.category][lang]
  const trialSheet = () => setBooking(true)
  return (
    <div className="lpost">
      <div className="lpost__progress" aria-hidden="true"><span ref={bar} /></div>
      <div ref={reading}>
        <header className="lpost__opening">
          <div className="lpost__cover">
            {post.cover
              ? <><img src={post.cover.src} srcSet={`${post.cover.small} 1200w, ${post.cover.src} 2400w`} sizes="100vw" width={post.cover.w} height={post.cover.h} fetchPriority="high"
                  alt={t('site.alt.' + post.cover.alt)} style={{ objectPosition: post.cover.position }} />
                <span className="lpost__illus">{t('learn.illustration')}</span></>
              : <img src={post.photo.src} width={post.photo.w} height={post.photo.h} fetchPriority="high"
                  alt={t('site.alt.' + post.photo.alt)} style={{ objectPosition: post.photo.position || '50% 50%' }} />}
          </div>
          <div className="scontainer lpost__band">
            <nav className="lpost__crumbs" aria-label={t('site.pages.crumbs')}>
              <Link to={learnIndexPath(lang)}>{t('learn.blog')}</Link><span aria-hidden="true">/</span><span>{cat}</span>
            </nav>
            <h1>{m.title}</h1>
            <p className="lpost__meta">
              <time dateTime={post.date}>{fmtDate(post.date, { day: 'numeric', month: 'long', year: 'numeric' })}</time>
              <span>{t('learn.minRead', { n: minutes })}</span>
            </p>
          </div>
        </header>
        <div className="scontainer lpost__layout">
          {toc.length >= 3 && (
            <div className="lpost__rail">
              <details className="lpost__toc" ref={tocRef} open>
                <summary>{t('learn.toc')}{current && <span className="lpost__now">{toc.find((h) => h.id === current)?.text}</span>}</summary>
                <nav aria-label={t('learn.toc')}>
                  <ol>{toc.map((h) => <li key={h.id} className={h.depth > 2 ? 'is-nested' : ''}>
                    <a href={`#${h.id}`} className={current === h.id ? 'is-current' : ''} aria-current={current === h.id ? 'location' : undefined}
                      onClick={(e) => { e.preventDefault(); const target = document.getElementById(h.id); if (!target) return
                        target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
                        history.replaceState(null, '', `#${h.id}`); setCurrent(h.id) }}>{h.text}</a></li>)}</ol>
                </nav>
              </details>
            </div>
          )}
          <article className="lpost__reading" aria-label={m.title}>
            <p className="lpost__lead">{m.lead}</p>
            {parts.map((part, i) => {
              if (i % 2 === 0) return part ? <div key={i} className="prose" dangerouslySetInnerHTML={{ __html: part }} /> : null
              if (part === 'offer') return <ClubCard key={i} kind={post.offer} onTrial={trialSheet} />
              if (part.startsWith('fig:')) return <Figure key={i} id={part.slice(4)} />
              const Chart = CHARTS[part.replace('chart:', '')]
              return Chart ? <Chart key={i} /> : null
            })}
            <footer className="lpost__foot">
              <h2>{t('learn.sources')}</h2>
              <ol className="lpost__sources">
                {post.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>)}
              </ol>
              {post.reviewedBy && <p className="lpost__reviewed">{t('learn.reviewed', { name: post.reviewedBy })}</p>}
            </footer>
          </article>
        </div>
      </div>
      <div className="scontainer lpost__tail">
        <ClubOffers first={post.offer} onTrial={trialSheet} />
        <section className="lpost__share" aria-labelledby="lpost-share">
          <h2 id="lpost-share">{t('learn.share')}</h2>
          <div className="lpost__sharelinks">
            <a href={`https://wa.me/?text=${encodeURIComponent(m.title + ' ' + url)}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><SiteIcon name="whatsapp" size={20} /></a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><SiteIcon name="facebook" size={20} /></a>
            <button type="button" onClick={copy} aria-label={t('learn.copy')}><SiteIcon name="link" size={20} /></button>
          </div>
          <p role="status" className="lpost__copied">{copied ? t('learn.copied') : ''}</p>
        </section>
        {related.length > 0 && (
          <section aria-labelledby="lpost-more">
            <h2 id="lpost-more" className="learn__section">{t('learn.related')}</h2>
            <div className="learn__grid">{related.map((p) => <PostCard key={p.id} post={p} lang={lang} />)}</div>
          </section>
        )}
      </div>
      {booking && <ServiceSheet service={{ key: 'classes', photo: SERVICE_PHOTOS.classes, alt: t('site.alt.riding'), position: SERVICE_PHOTOS.classes.position,
        initial: { tab: 'single', single: 'trial' } }} onClose={() => setBooking(false)} />}
    </div>
  )
}
