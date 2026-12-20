import { InnerPage } from './InnerPage.jsx'
import { ContactForm } from './ContactForm.jsx'
import CookieBanner from './measure/CookieBanner.jsx'
import { RouteVideo, RouteVideoLink } from './RouteVideo.jsx'
import { TrialSheet, openTrial } from './TrialSheet.jsx'
import { openCookies, pageView, startMeasure } from './measure/track.js'
import { learnIndexPath, LIVE_POSTS, postPath } from './learn/posts.js'
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { BrandLogo, Logo } from '../components/Logo.jsx'
import { CourseHorse } from './Course.jsx'
import { SiteIcon } from '../components/site/Icons.jsx'
import { waLink } from '../components/ui.jsx'
import { lockScroll } from '../lib/scrollLock.js'
import { isStandalone } from '../lib/install.js'
import { SECTIONS, pages, topicPath, pagePath, routeFor, homePath, sectionId } from './routes.js'
import { CONTACT, PHOTOS, SHOP_NEW_UNTIL, SLOGAN, mapDirections } from './content.js'
import { reducedMotion, useReveal, useNearby } from './motion.jsx'
import { openCart, useCart, useShop } from './shop/shopApi.js'
import { ScreenBoundary } from '../components/ScreenError.jsx'
import { useApplyOnRouteChange } from '../lib/update.js'
import { CATEGORY_SLUGS, categoryFromSlug } from '../data/shop.js'
import './site.css'

const LANG_KEY = 'hipico.lang'
// An English visitor coming back to "/" goes to "/en" (only on the first page they open, never after a click).
const initialPath = typeof window === 'undefined' ? '' : window.location.pathname
let redirected = false
const storedLang = () => { try { return localStorage.getItem(LANG_KEY) } catch { return null } }

function fragmentId(hash) {
  const id = hash.slice(1)
  try { return decodeURIComponent(id) } catch { return id }
}

/** Signed in on this device, or the app is installed: "App del club" opens the app, otherwise the download page. */
function hasApp() {
  if (isStandalone()) return true
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if ((k.startsWith('sb-') && k.endsWith('-auth-token')) || k === 'hipico.paused') return true
    }
  } catch { /* ignore */ }
  return false
}

export function AppButton({ className = '', children, tone = 'deep' }) {
  const { t } = useI18n()
  const [to, setTo] = useState('/descargar')
  useEffect(() => { setTo(hasApp() ? '/app' : '/descargar') }, [])
  return <Link reloadDocument to={to} className={`sbtn sbtn--${tone} ${className}`}><span className="sbtn__in">{children || t('site.appButton')}</span></Link>
}

export const shopPath = (lang) => pagePath('shop', lang)
const isShopPath = (path) => routeFor(path)?.page.key === 'shop'

const primary = ['classes', 'horses', 'team', 'competitions', 'boarding']
const extra = ['therapy', ...pages.filter(p => !p.hidden && !['home', 'shop', ...primary].includes(p.key)).map(p => p.key)]

function MoreMenu({ active, children }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (!open) return
    const away = e => { if (!box.current?.contains(e.target)) setOpen(false) }
    const escape = e => {
      if (e.key === 'Escape') {
        setOpen(false)
        box.current?.querySelector('button').focus()
      }
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('focusin', away)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('focusin', away)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return <div className="bar-more" ref={box}>
    <button type="button" data-key="more" aria-expanded={open} className={active ? 'is-active' : ''} onClick={() => setOpen(!open)}>
      {t('site.pages.more')} <SiteIcon name="chevronDown" size={12} />
    </button>
    {open && <div className="bar-more__links" onClick={() => setOpen(false)}>{children}</div>}
  </div>
}

/* ───────── The scroll: which section is on screen, how far down the page, dark or light under the bar ───────── */
function useScrollState(lang, pathname) {
  const [state, setState] = useState({ active: null, dark: true, heroGone: false, nearEnd: false, scrolled: false })
  const progress = useRef(null)
  useEffect(() => {
    let raf = 0
    const move = () => {
      raf = 0
      const vh = window.innerHeight
      const max = document.documentElement.scrollHeight - vh
      if (progress.current) progress.current.style.clipPath = `inset(0 ${(100 - (max > 0 ? Math.min(1, window.scrollY / max) : 0) * 100).toFixed(2)}% 0 0)`
      let active = null
      for (const s of SECTIONS) {
        const el = document.getElementById(s[lang])
        if (el && el.getBoundingClientRect().top <= vh * 0.4) active = s.key
      }
      const dark = [...document.querySelectorAll('[data-tone="dark"]')].some((el) => {
        const r = el.getBoundingClientRect()
        return r.top <= 28 && r.bottom > 28
      })
      const hero = document.querySelector('.shero')
      const visit = document.getElementById(sectionId('visit', lang))
      const heroGone = hero ? hero.getBoundingClientRect().bottom < 80 : true
      const nearEnd = visit ? visit.getBoundingClientRect().top < vh * 0.9 : false
      // Past 8 px the bar gets its background (olivewood glass over dark sections): its links never sit on the hero title.
      const scrolled = window.scrollY > 8
      setState((p) => (p.active === active && p.dark === dark && p.heroGone === heroGone && p.nearEnd === nearEnd && p.scrolled === scrolled ? p : { active, dark, heroGone, nearEnd, scrolled }))
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(move) }
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    move()
    const late = setTimeout(move, 600)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); clearTimeout(late) }
  }, [lang, pathname])
  return [state, progress]
}

/** Switch the language, keeping the place: the same section, or the same shop category and product. */
function useLangGo(active, onDone) {
  const { lang, setLang } = useI18n()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  return (l) => {
    if (l === lang) { onDone?.(); return }
    const page = routeFor(pathname)?.page
    let to
    if (isShopPath(pathname)) {
      const q = new URLSearchParams(search)
      const cat = categoryFromSlug(q.get('cat'))
      if (cat) q.set('cat', CATEGORY_SLUGS[l][cat])
      to = shopPath(l) + (q.toString() ? `?${q}` : '')
    } else if (page && page.key !== 'home') to = page[l].path
    else to = homePath(l) // STEP-101: a new language starts at the top of the page, not at the section in view
    const swap = () => flushSync(() => { setLang(l); navigate(to, { replace: false }) })
    onDone?.()
    if (document.startViewTransition && !reducedMotion()) document.startViewTransition(swap)
    else swap()
  }
}

const LANGS = ['es', 'en', 'fr', 'ru']
/** "ES ▾": a small card with Español / English (the current one checked); Esc or a click outside closes it, arrows move. */
function LangMenu({ active, onDone, long, up }) {
  const { lang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const go = useLangGo(active, () => { setOpen(false); onDone?.() })
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    const key = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); box.current?.querySelector('.langm__btn')?.focus() }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const items = [...box.current.querySelectorAll('[role="menuitemradio"]')]
        const i = items.indexOf(document.activeElement)
        items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus()
      }
    }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', key)
    box.current?.querySelector('[aria-checked="true"]')?.focus()
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <div className={`langm ${up ? 'langm--up' : ''}`} ref={box}>
      {long && <span className="langm__label">{t('site.langLabel')}</span>}
      <button type="button" className="langm__btn" aria-haspopup="menu" aria-expanded={open} aria-label={t('common.language')} onClick={() => setOpen((o) => !o)}>
        {long ? t(`site.langName.${lang}`) : lang.toUpperCase()}<SiteIcon name="chevronDown" size={long ? 14 : 8} />
      </button>
      {open && (
        <div className="langm__card" role="menu">
          {LANGS.map((l) => (
            <button key={l} type="button" role="menuitemradio" aria-checked={lang === l} className={lang === l ? 'is-active' : ''} onClick={() => go(l)}>
              <span>{t(`site.langName.${l}`)}</span>{lang === l && <SiteIcon name="check" size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Tienda in the bar: the bag (with the cart's count), the word in mustard, "Nuevo" for its first weeks. */
function ShopNavLink({ onShop, onClick, sheet }) {
  const { t, lang } = useI18n()
  const n = useCart().reduce((a, l) => a + (l.qty || 0), 0)
  const isNew = new Date().toISOString().slice(0, 10) <= SHOP_NEW_UNTIL
  const go = (e) => { if (onShop && n) { e.preventDefault(); openCart() } onClick?.() }
  return (
    <Link to={shopPath(lang)} data-key="shop" className={`sbar__shop ${onShop ? 'is-active' : ''}`} aria-current={onShop ? 'page' : undefined}
      aria-label={n ? `${t('shop.nav')} · ${t('shop.cart.open', { n })}` : undefined} onClick={go}>
      <span className="sbar__shopicon"><SiteIcon name="bag" size={sheet ? 22 : 15} />{n > 0 && <span className="sbar__bagn">{n}</span>}</span>
      {t('shop.nav')}
      {isNew && <em className="sbar__new">{t('shop.newTag')}</em>}
    </Link>
  )
}

/** Slim glass bar: logo · sections with a sliding underline (scroll-spy) · ES/EN · App del club; a jump-pole progress line. */
function SiteBar({ scroll, progress, onShop, shopOn }) {
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const nav = useRef(null)
  const { pathname } = useLocation()
  const page = routeFor(pathname)?.page
  const inner = page && page.key !== 'home'
  const active = inner ? page.parent || page.key : scroll.active
  const underline = extra.includes(active) ? 'more' : active
  const [line, setLine] = useState(null)
  const [open, setOpen] = useState(false)
  useLayoutEffect(() => {
    const place = () => {
      const a = underline && nav.current?.querySelector(`[data-key="${underline}"]`)
      setLine(a ? { left: a.offsetLeft, width: a.offsetWidth } : null)
    }
    place()
    window.addEventListener('resize', place)
    document.fonts?.ready.then(place)
    return () => window.removeEventListener('resize', place)
  }, [underline, lang, shopOn])
  const navLink = key => {
    const entry = pages.find(p => p.key === key)
    const label = entry?.[lang].label || t(key === 'team' ? 'site.pages.about' : 'site.nav.' + key)
    const to = topicPath(key, lang)
    const again = () => { // same address again: the router doesn't move, so land here
      const [path, id] = to.split('#')
      if (id && path === pathname && fragmentId(window.location.hash) === id) {
        const el = document.getElementById(id)
        if (el) landOnTitle(el)
      }
    }
    return <Link key={key} to={to} data-key={key} onClick={() => { setOpen(false); again() }}
      className={active === key ? 'is-active' : ''} aria-current={active === key ? entry ? 'page' : 'location' : undefined}>{label}</Link>
  }
  const openBag = () => (onShop ? openCart() : navigate(`${shopPath(lang)}?carrito=1`))
  const toggle = useRef(null)
  const panel = useRef(null)
  useEffect(() => {
    if (!open) return
    const unlock = lockScroll()
    const trigger = toggle.current
    panel.current.querySelector('a')?.focus({ preventScroll: true })
    const key = e => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key !== 'Tab') return
      const controls = panel.current.querySelectorAll('a[href], button:not(:disabled)')
      const first = controls[0], last = controls[controls.length - 1]
      if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      }
    }
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      unlock()
      trigger?.focus({ preventScroll: true })
    }
  }, [open])
  return (
    <>
      <header className={`sbar ${scroll.dark ? 'is-dark' : ''} ${inner || scroll.scrolled ? 'is-solid' : ''}`}>
        <div className="sbar__inner">
          <a href={`${homePath(lang)}#top`} className="sbar__logo" aria-label={t('site.homeLabel')}><BrandLogo variant={scroll.dark ? 'white' : 'green'} height={40} /></a>
          <nav className="sbar__nav" ref={nav} aria-label={t('site.navLabel')}>
            {primary.map(navLink)}
            {shopOn && <ShopNavLink onShop={onShop} />}
            <MoreMenu active={extra.includes(active)}>{extra.map(navLink)}</MoreMenu>
            <span className="sbar__line" style={line ? { transform: `translateX(${line.left}px)`, width: line.width } : { opacity: 0 }} aria-hidden="true" />
          </nav>
          <div className="sbar__end">
            <span className="sbar__lang"><LangMenu active={scroll.active} /></span>
            <Link reloadDocument to="/app" className="sbar__login">{t('landing.signIn')}</Link>
            <Bag onOpen={openBag} />
            <AppButton className="sbtn--sm" tone="sage" />
            <button type="button" className="sbar__menu" ref={toggle} aria-expanded={open} aria-controls="ssheet" onClick={() => setOpen(true)} aria-label={t('site.menuOpen')}>
              <SiteIcon name="menu" size={24} />
            </button>
          </div>
        </div>
        <span className="sbar__progress" ref={progress} aria-hidden="true" />
      </header>
      {open && (
        <div className="ssheet" id="ssheet" role="dialog" aria-modal="true" aria-label={t('site.navLabel')}>
          <button type="button" className="ssheet__scrim" tabIndex={-1} aria-label={t('site.menuClose')} onClick={() => setOpen(false)} />
          <div className="ssheet__panel" ref={panel}>
            <span className="ssheet__grab" aria-hidden="true" />
            <nav className="ssheet__nav">
              <strong>{t('site.pages.club')}</strong>
              {['home', 'team', 'horses'].map(navLink)}
              <strong>{t('site.pages.activities')}</strong>
              {['classes', 'competitions', 'boarding', ...extra.filter(key => key !== 'visit')].map(navLink)}
              <strong>{t('site.nav.visit')}</strong>
              {navLink('visit')}
              {shopOn && <ShopNavLink onShop={onShop} sheet onClick={() => setOpen(false)} />}
            </nav>
            <AppButton tone="sage" />
            <div className="ssheet__foot">
              <LangMenu active={scroll.active} onDone={() => setOpen(false)} long up />
              <Link reloadDocument to="/app" className="sbar__login">{t('landing.signIn')}</Link>
              <button type="button" className="ssheet__close" onClick={() => setOpen(false)}><SiteIcon name="x" size={20} /> {t('site.menuClose')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/** The bag after "Entrar" while the cart has something: opens the cart (on the shop) or goes to it. */
function Bag({ onOpen }) {
  const { t } = useI18n()
  const n = useCart().reduce((a, l) => a + (l.qty || 0), 0)
  if (!n) return null
  return (
    <button type="button" className="sbar__bag" aria-label={t('shop.cart.open', { n })} onClick={onOpen}>
      <SiteIcon name="bag" size={22} /><span className="sbar__bagn">{n}</span>
    </button>
  )
}

/** STEP-95B: four even columns: El club · Actividades · Blog · a small "Escríbenos" form. Page colour, no band. */
function SiteMap() {
  const { t, lang } = useI18n()
  const label = key => pages.find(p => p.key === key)?.[lang].label || t(key === 'team' ? 'site.pages.about' : 'site.nav.' + key)
  const link = key => <li key={key}><Link to={topicPath(key, lang)}>{label(key)}</Link></li>
  const posts = [...LIVE_POSTS].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  return (
    <div className="scontainer smap">
      <section className="smap__contact" aria-labelledby="smap-contact-title">
        <a className="smap__logo" href={`${homePath(lang)}#top`}><Logo /></a>
        <h2 className="smap__title" id="smap-contact-title">{t('site.footer.contact')}</h2>
        <ul>
          <li><a href={waLink(t('site.wa.general'))} target="_blank" rel="noopener noreferrer"><SiteIcon name="whatsapp" size={18} /> {CONTACT.phone}</a></li>
          <li><a href={`mailto:${CONTACT.email}`}><SiteIcon name="mail" size={18} /> <span className="break">{CONTACT.email}</span></a></li>
          <li><a href={mapDirections} target="_blank" rel="noopener noreferrer"><SiteIcon name="pin" size={18} /> <span>{CONTACT.address}</span></a></li>
          <li><RouteVideoLink className="smap__routebtn" size={18} /></li>
        </ul>
        <div className="sfooter__social">
          <a href={waLink(t('site.wa.general'))} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><SiteIcon name="whatsapp" /></a>
          <a href={CONTACT.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><SiteIcon name="instagram" /></a>
          <a href={CONTACT.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><SiteIcon name="facebook" /></a>
        </div>
      </section>
      <nav className="smap__cols" aria-label={t('site.footer.map')}>
        <div>
          <h2 className="smap__title">{t('site.pages.club')}</h2>
          <ul>{['home', 'team', 'horses', 'visit'].map(link)}</ul>
        </div>
        <div>
          <h2 className="smap__title">{t('site.pages.activities')}</h2>
          <ul>{['classes', 'services', 'competitions', 'therapy', 'boarding', 'community', 'app'].map(link)}</ul>
        </div>
        <div>
          <h2 className="smap__title">{t('learn.blog')}</h2>
          <ul>
            {posts.map(p => <li key={p.id}><Link to={postPath(p, lang)}>{p[lang].title}</Link></li>)}
            <li><Link className="smap__all" to={learnIndexPath(lang)}>{t('site.footer.allPosts')} <span aria-hidden="true">→</span></Link></li>
          </ul>
        </div>
      </nav>
      <section className="smap__form" aria-labelledby="smap-form-title">
        <ContactForm compact titleId="smap-form-title" autoFocus={false} />
      </section>
    </div>
  )
}

function SiteFooter() {
  const footer = useRef(null)
  const near = useNearby(footer)
  const { t, lang } = useI18n()
  return (
    <footer className="sfooter" data-tone="light">
      <FollowCarousel />
      <p className="sfooter__slogan">{SLOGAN[lang] || SLOGAN.es}</p>
      <div ref={footer} className="sgallop" aria-hidden="true">{near && <CourseHorse />}</div>
      <SiteMap />
      <div className="scontainer sfooter__legal">
        <span>© {new Date().getFullYear()} Hípico Riviera Maya · {t('site.footer.place')}</span>
        <span className="sfooter__links"><Link to={pagePath('privacy', lang)}>{t('site.cookies.privacy')}</Link><button type="button" className="sfooter__cookies" onClick={openCookies}>{t('site.cookies.cookies')}</button><Link reloadDocument to="/descargar">{t('site.footer.download')}</Link><Link reloadDocument to="/app">{t('landing.signIn')}</Link><Link reloadDocument to="/admin">{t('site.footer.admin')}</Link></span>
      </div>
    </footer>
  )
}

/** STEP-94: an anchor lands on the section's title (24 px under the bar), not on the section box. Photos above that
 * finish loading can push the page down, so for 1.5 s the position is corrected, until the visitor scrolls themselves. */
function landOnTitle(section) {
  const labelled = section.getAttribute('aria-labelledby')
  const target = (labelled && document.getElementById(labelled)) || section
  const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 64
  const place = () => window.scrollTo(0, Math.max(0, target.getBoundingClientRect().top + window.scrollY - bar - 24))
  place()
  let done = false
  const finish = () => {
    if (done) return
    done = true
    observer.disconnect()
    clearTimeout(timer)
    for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) window.removeEventListener(e, finish)
  }
  const observer = new ResizeObserver(() => { if (!done) place() })
  observer.observe(document.body)
  const timer = setTimeout(finish, 1500)
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) window.addEventListener(e, finish, { passive: true })
  return finish
}

/** The club website around the one page: the glass bar, the phone's sticky "clase muestra" button and the footer. */
export default function SiteLayout({ lang }) {
  const { t, lang: current, setLang } = useI18n()
  const { pathname, hash, state } = useLocation()
  const previous = useRef(pathname)
  const root = useRef(null)
  const [motion, setMotion] = useState(false)
  useEffect(() => { setMotion(!reducedMotion()) }, [])
  const stored = storedLang()
  const toEnglish = !redirected && lang === 'es' && pathname === '/' && initialPath === '/' && ['en', 'fr', 'ru'].includes(stored)
  const navigate = useNavigate()
  useEffect(() => { if (toEnglish) navigate('/' + stored, { replace: true }); redirected = true }, [])
  useEffect(() => { if (!toEnglish && current !== lang) setLang(lang) }, [lang, current, setLang, toEnglish])
  // Land on the section in the address (old page links and the language switch use it).
  useEffect(() => {
    if (current !== lang) return undefined
    const id = fragmentId(hash)
    let stop = () => {}
    const go = () => {
      const el = id && id !== 'top' ? document.getElementById(id) : null
      if (el) stop = landOnTitle(el)
      else if (!state?.keep) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    }
    const raf = requestAnimationFrame(go)
    return () => { cancelAnimationFrame(raf); stop() }
  }, [pathname, hash, current, lang, state])
  const onShop = isShopPath(pathname)
  useApplyOnRouteChange(pathname) // a new version waiting: taken on the next page change
  const shop = useShop()
  const shopOn = shop?.on !== false
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    const head = document.getElementById('page-heads')
    if (!head) return
    const html = JSON.parse(head.textContent)[routeFor(pathname)?.path]
    if (html) {
      document.head.querySelectorAll('[data-seo]').forEach(node => node.remove())
      document.head.insertAdjacentHTML('beforeend', html)
    }
  }, [pathname])
  // STEP-96: consent and measurement start on the public site only; one page view per route (after the head swap).
  useEffect(() => { startMeasure() }, [])
  useEffect(() => {
    if (current !== lang) return undefined
    const raf = requestAnimationFrame(() => pageView(lang))
    return () => cancelAnimationFrame(raf)
  }, [pathname, current, lang])
  useReveal(root, current)
  const [scroll, progress] = useScrollState(lang, pathname)
  const page = routeFor(pathname)?.page
  const inner = page && page.key !== 'home'
  const cta = scroll.heroGone && !scroll.nearEnd && !inner
  const body = inner ? <InnerPage page={page} shopOn={shopOn}><Outlet /></InnerPage> : <Outlet />
  return (
    <div className={`site ${motion ? 'has-motion' : ''}`} ref={root} id="top">
      <a href="#main" className="skip">{t('site.skip')}</a>
      <SiteBar scroll={scroll} progress={progress} onShop={onShop} shopOn={shopOn} />
      <main id="main">{current === lang ? <ScreenBoundary key={pathname}><Suspense fallback={<div className="route-wait" />}>{body}</Suspense></ScreenBoundary> : null}</main>
      <button type="button" className={`smobilecta sbtn sbtn--deep ${cta ? 'is-on' : ''}`} aria-haspopup="dialog" onClick={openTrial}
        tabIndex={cta ? undefined : -1} aria-hidden={cta ? undefined : 'true'}><span className="sbtn__in"><SiteIcon name="calendar" size={20} /> {t('site.ctaTrial')}</span></button>
      <WaFloat />
      <SiteFooter />
      <CookieBanner />
      <RouteVideo />
      <TrialSheet />
    </div>
  )
}

const FOLLOW_TILES = [
  { ...PHOTOS.jumpBay, alt: 'jumpBay' }, { ...PHOTOS.mareFoal, alt: 'mareFoal' }, { src: '/img/gallery/kid-pony-flamboyan.webp', w: 2000, h: 1091, alt: 'kidPony' },
  { ...PHOTOS.rosette, alt: 'rosette' }, { ...PHOTOS.rider, alt: 'rider' }, { src: '/img/gallery/grooming-hands.webp', w: 2000, h: 1091, alt: 'grooming' },
  { ...PHOTOS.paddock, alt: 'paddock' }, { ...PHOTOS.jumpGrey, alt: 'jumpGrey' }, { src: '/img/gallery/horse-rope-jungle.webp', w: 1600, h: 873, alt: 'horseJungle' },
  { ...PHOTOS.families, alt: 'families' }, { src: '/img/club/girl-riding-flamboyan-800.webp', w: 800, h: 1067, alt: 'riding' }, { src: '/img/gallery/hooves-sand-sunset.webp', w: 2000, h: 1091, alt: 'hooves' },
  { ...PHOTOS.fence, alt: 'fence' }, { src: '/img/club/horse-grazing.webp', w: 808, h: 1080, alt: 'grazing' }, { src: '/img/gallery/jump-sunset.webp', w: 2000, h: 1091, alt: 'jumpSunset' },
]

/** STEP-105: the WhatsApp floater (computers only; phones have their bottom bar). Shows after the first screen,
 * hides while the footer (which has WhatsApp twice) is on screen. */
function WaFloat() {
  const { t } = useI18n()
  const [past, setPast] = useState(false)
  const [footer, setFooter] = useState(false)
  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > window.innerHeight * 0.6)
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true })
    const el = document.querySelector('.sfooter .smap')
    const io = el && new IntersectionObserver(([e]) => setFooter(e.isIntersecting), { rootMargin: '0px 0px 120px 0px' })
    if (el) io.observe(el)
    return () => { window.removeEventListener('scroll', onScroll); io?.disconnect() }
  }, [])
  const on = past && !footer
  return (
    <a className={`swafloat ${on ? 'is-on' : ''}`} href={waLink(t('site.wa.general'))} target="_blank" rel="noopener noreferrer"
      aria-label={t('site.waFloat')} aria-hidden={on ? undefined : 'true'} tabIndex={on ? undefined : -1}>
      <span className="swafloat__label" aria-hidden="true">{t('site.waFloat')}</span>
      <span className="swafloat__dot"><SiteIcon name="whatsapp" size={24} /></span>
    </a>
  )
}

/** STEP-104: Síguenos — a card with Instagram and Facebook, and a carousel of club photos (each opens Instagram).
 * When the real feed is connected (Behold / Instagram API), the same carousel shows the latest posts. */
function FollowCarousel() {
  const { t } = useI18n()
  const track = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const update = () => { const el = track.current; if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }) }
  useEffect(() => { update(); window.addEventListener('resize', update); return () => window.removeEventListener('resize', update) }, [])
  const go = (dir) => { const el = track.current; el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }
  return (
    <section className="scontainer sfollow" aria-labelledby="sfollow-title">
      <div className="sfollow__card">
        <div className="sfollow__head">
          <div>
            <h2 id="sfollow-title" className="sfollow__title">{t('site.follow.title2')}</h2>
            <p className="sfollow__lead">{t('site.follow.lead')}</p>
          </div>
          <div className="sfollow__nets">
            <a className="sbtn sbtn--line sbtn--sm" href={CONTACT.instagram} target="_blank" rel="noopener noreferrer"><span className="sbtn__in"><SiteIcon name="instagram" size={18} /> Instagram</span></a>
            <a className="sbtn sbtn--line sbtn--sm" href={CONTACT.facebook} target="_blank" rel="noopener noreferrer"><span className="sbtn__in"><SiteIcon name="facebook" size={18} /> Facebook</span></a>
          </div>
        </div>
        <div className="sfollow__stage">
          <ul className="sfollow__tiles" ref={track} onScroll={update} aria-label={t('site.follow.photos')}>
            {FOLLOW_TILES.map(p => <li key={p.src}>
              <a className="sfollow__tile" href={CONTACT.instagram} target="_blank" rel="noopener noreferrer" aria-label={`${t('site.alt.' + p.alt)} · ${t('site.follow.instagram')}`}>
                <img src={p.src} width={p.w} height={p.h} loading="lazy" alt={t('site.alt.' + p.alt)} />
                <span className="sfollow__glyph" aria-hidden="true"><SiteIcon name="instagram" size={26} /></span>
              </a>
            </li>)}
          </ul>
          <button type="button" className="sfollow__arrow sfollow__arrow--prev" onClick={() => go(-1)} disabled={edge.start} aria-label={t('site.follow.prev')}><SiteIcon name="arrowLeft" size={20} /></button>
          <button type="button" className="sfollow__arrow sfollow__arrow--next" onClick={() => go(1)} disabled={edge.end} aria-label={t('site.follow.next')}><SiteIcon name="arrowRight" size={20} /></button>
        </div>
        <a className="sfollow__handle" href={CONTACT.instagram} target="_blank" rel="noopener noreferrer">{CONTACT.instagramHandle}</a>
      </div>
    </section>
  )
}
