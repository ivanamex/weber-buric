import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { waLink } from '../components/ui.jsx'
import { SiteIcon } from '../components/site/Icons.jsx'
import { SERVICE_PHOTOS } from './content.js'
import { pages, topicPath } from './routes.js'
import { responsive } from './snapshot.js'
import { ServiceSheet } from './ServiceSheet.jsx'

export function InnerPage({ page, children, shopOn }) {
  const { t, lang } = useI18n()
  const [booking, setBooking] = useState(false)
  const [fallback, setFallback] = useState(false)
  const shop = page.key === 'shop'
  const photo = SERVICE_PHOTOS.classes
  const hero = fallback ? photo.src : page.image
  const related = ['classes', shop ? 'visit' : shopOn ? 'shop' : 'horses', 'team']
  const label = key => pages.find(p => p.key === key)?.[lang].label ||
    t(key === 'team' ? 'site.pages.about' : 'site.nav.' + key)
  return <>
    <header className="shophero inner-hero" data-tone="dark">
      <img className="shophero__img" src={hero} sizes="100vw" fetchPriority="high"
        width={fallback ? photo.w : shop ? 1916 : 1280} height={fallback ? photo.h : shop ? 821 : 720}
        {...(shop && !fallback ? { srcSet: '/img/shop/hero-960.webp 960w, /img/shop/hero.webp 1916w' } : responsive(hero, '100vw'))}
        alt={t(fallback ? 'site.alt.riding' : shop ? 'shop.heroAlt' : 'site.alt.paddock')} onError={() => setFallback(true)} />
      <div className="scontainer">
        <div className="shophero__in">
          <nav className="inner-crumbs" aria-label={t('site.pages.crumbs')}>
            <Link to={topicPath('home', lang)}>{label('home')}</Link>
            <span aria-hidden="true">›</span><span aria-current="page">{label(page.key)}</span>
          </nav>
          <p className="shophero__eyebrow">{t(shop ? 'shop.eyebrow' : 'site.pages.eyebrow')}</p>
          <h1>{shop ? t('shop.title') : label(page.key)}</h1>
          <p>{t(shop ? 'shop.heroLine' : 'site.pages.line')}</p>
        </div>
      </div>
    </header>
    {children}
    <div className="inner-next">
      <button type="button" className="sbtn sbtn--deep" onClick={() => setBooking(true)}><span className="sbtn__in">{t('site.pages.trial')}</span></button>
      <a className="sbtn sbtn--line" href={waLink(t('site.wa.trial'))} target="_blank" rel="noopener noreferrer">
        <span className="sbtn__in"><SiteIcon name="whatsapp" size={20} />{t('site.pages.whatsapp')}</span>
      </a>
    </div>
    <section className="scontainer inner-related">
      <h2>{t('site.pages.related')}</h2>
      {related.map(key => <Link key={key} className="slinkarrow" to={topicPath(key, lang)}>{label(key)} <span aria-hidden="true">→</span></Link>)}
    </section>
    {booking && <ServiceSheet service={{ key: 'classes', photo, alt: t('site.alt.' + photo.alt), position: photo.position,
      initial: { tab: 'single', single: 'trial' } }} onClose={() => setBooking(false)} />}
  </>
}
