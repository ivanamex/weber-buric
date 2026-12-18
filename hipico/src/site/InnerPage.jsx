import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { waLink } from '../components/ui.jsx'
import { SiteIcon } from '../components/site/Icons.jsx'
import { SERVICE_PHOTOS, PHOTOS } from './content.js'
import { CLASS_PRICES } from '../data/prices.js'
import { pages, topicPath } from './routes.js'
import { POSTS, CATEGORIES } from './learn/posts.js'
import { responsive } from './snapshot.js'
import { ServiceSheet } from './ServiceSheet.jsx'

export function InnerPage({ page, children, shopOn }) {
  const { t, lang } = useI18n()
  const [booking, setBooking] = useState(false)
  const [fallback, setFallback] = useState(false)
  const shop = page.key === 'shop'
  const post = page.post && POSTS.find(p => p.id === page.post)
  const photo = SERVICE_PHOTOS.classes
  const hero = fallback ? photo.src : page.image
  const related = (shop ? ['classes', 'horses', 'visit'] : post ? ['learn', 'classes', 'boarding'] : page.key === 'learn' ? ['classes', 'horses', 'boarding']
    : ['classes', shopOn ? 'shop' : 'horses', 'team']).filter(k => k !== page.key)
  const trial = CLASS_PRICES.trial
  const label = key => pages.find(p => p.key === key)?.[lang].label ||
    t(key === 'team' ? 'site.pages.about' : 'site.nav.' + key)
  const crumbs = ['home', ...(page.parent ? [page.parent] : [])]
  return <>
    {post ? <header className="inner-hero inner-hero--plain" data-tone="light">
      <div className="scontainer">
        <nav className="inner-crumbs" aria-label={t('site.pages.crumbs')}>
          {crumbs.map(key => <span key={key} className="inner-crumbs__step"><Link to={topicPath(key, lang)}>{label(key)}</Link><span aria-hidden="true">›</span></span>)}
          <span aria-current="page">{label(page.key)}</span>
        </nav>
        <p className="spill">{CATEGORIES[post.category][lang]}</p>
        <h1>{post[lang].title}</h1>
        <p className="inner-hero__lead">{post[lang].lead}</p>
      </div>
    </header> : <header className="shophero inner-hero" data-tone="dark">
      <img className="shophero__img" src={hero} sizes="100vw" fetchPriority="high"
        width={fallback ? photo.w : shop ? 1916 : 1280} height={fallback ? photo.h : shop ? 821 : 720}
        {...(shop && !fallback ? { srcSet: '/img/shop/hero-960.webp 960w, /img/shop/hero.webp 1916w' } : responsive(hero, '100vw'))}
        alt={t(fallback ? 'site.alt.riding' : shop ? 'shop.heroAlt' : 'site.alt.' + (page.alt || 'paddock'))} onError={() => setFallback(true)} />
      <div className="scontainer">
        <div className="shophero__in">
          <nav className="inner-crumbs" aria-label={t('site.pages.crumbs')}>
            <Link to={topicPath('home', lang)}>{label('home')}</Link>
            <span aria-hidden="true">›</span><span aria-current="page">{label(page.key)}</span>
          </nav>
          <p className="shophero__eyebrow">{t(shop ? 'shop.eyebrow' : 'site.pages.eyebrow')}</p>
          <h1>{shop ? t('shop.title') : page.key === 'learn' ? t('learn.title') : label(page.key)}</h1>
          <p>{t(shop ? 'shop.heroLine' : page.key === 'learn' ? 'learn.line' : 'site.pages.line')}</p>
        </div>
      </div>
    </header>}
    {children}
    {!shop && <section className="scontainer inner-next">
      <div className="inner-next__card">
        <img className="inner-next__img" src={PHOTOS.rider.src} width={PHOTOS.rider.w} height={PHOTOS.rider.h} loading="lazy" alt={t('site.alt.rider')} style={{ objectPosition: '50% 15%' }} />
        <div className="inner-next__body">
          <h2>{t('site.pages.nextTitle')}</h2>
          <p>{t(trial ? 'site.pages.nextLine' : 'site.pages.nextLineNoPrice', { price: trial })}</p>
          <div className="inner-next__btns">
            <button type="button" className="sbtn sbtn--deep" onClick={() => setBooking(true)}><span className="sbtn__in">{t('site.pages.trial')}</span></button>
            <a className="sbtn sbtn--line" href={waLink(t('site.wa.trial'))} target="_blank" rel="noopener noreferrer">
              <span className="sbtn__in"><SiteIcon name="whatsapp" size={20} />{t('site.pages.whatsapp')}</span>
            </a>
          </div>
        </div>
      </div>
    </section>}
    <section className="scontainer inner-related">
      <h2>{t('site.pages.related')}</h2>
      <div className="inner-related__grid">
        {related.map(key => {
          const ph = RELATED_PHOTOS[key]
          return <Link key={key} className="relcard" to={topicPath(key, lang)}>
            <span className="relcard__ph"><img src={ph.src} width={ph.w} height={ph.h} loading="lazy" alt={ph.alt ? t('site.alt.' + ph.alt) : t('shop.heroAlt')} style={{ objectPosition: ph.position || '50% 50%' }} /></span>
            <span className="relcard__name">{label(key)}</span>
            <span className="relcard__line">{t('site.pages.relatedLine.' + key)}</span>
            <span className="relcard__go">{t('site.pages.see')} <span aria-hidden="true">→</span></span>
          </Link>
        })}
      </div>
    </section>
    {booking && <ServiceSheet service={{ key: 'classes', photo, alt: t('site.alt.' + photo.alt), position: photo.position,
      initial: { tab: 'single', single: 'trial' } }} onClose={() => setBooking(false)} />}
  </>
}

const RELATED_PHOTOS = {
  classes: SERVICE_PHOTOS.classes,
  horses: { ...PHOTOS.fence, alt: 'fence', position: '50% 30%' },
  team: { ...PHOTOS.families, alt: 'families' },
  visit: { ...PHOTOS.paddock, alt: 'paddock' },
  shop: { src: '/img/shop/hero-960.webp', w: 960, h: 411 },
  learn: SERVICE_PHOTOS.early,
  boarding: { ...PHOTOS.paddock, alt: 'paddock' },
}
