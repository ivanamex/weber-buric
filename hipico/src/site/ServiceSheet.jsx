import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { SiteIcon } from '../components/site/Icons.jsx'
import { waLink } from '../components/ui.jsx'
import { useSiteData } from './siteData.js'
import { BIG } from './content.js'
import { ContactForm } from './ContactForm.jsx'
import { Enroll } from './Enroll.jsx'
import { lockScroll } from '../lib/scrollLock.js'

const wa = (text) => ({ href: waLink(text), target: '_blank', rel: 'noopener noreferrer' })
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * The website's lightbox: photo on the left, content on the right (stacked and scrolling inside on phones).
 * Esc and the close button close it; Tab stays inside while it's open.
 */
/** STEP-106: the profile's photos as one swipe gallery: one photo per view, small arrows, counter and dots. */
function PhotoGallery({ photos, alt }) {
  const { t } = useI18n()
  const track = useRef(null)
  const [at, setAt] = useState(0)
  const go = (i) => {
    const el = track.current; if (!el) return
    const n = Math.max(0, Math.min(photos.length - 1, i))
    el.scrollTo({ left: n * el.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  const onScroll = () => { const el = track.current; if (el) setAt(Math.round(el.scrollLeft / el.clientWidth)) }
  const onKey = (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1) } if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1) } }
  return (
    <figure className="ssheet2__photo pfgal" aria-roledescription="carousel" aria-label={alt}>
      <div className="pfgal__track" ref={track} onScroll={onScroll} onKeyDown={onKey} tabIndex={0} aria-label={t('site.photoGallery.label', { name: alt })}>
        {photos.map((src, i) => <img key={src} src={src} width={800} height={1000} alt={`${alt} · ${i + 1}/${photos.length}`} loading={i ? 'lazy' : undefined} />)}
      </div>
      <button type="button" className="pfgal__arrow pfgal__arrow--prev" onClick={() => go(at - 1)} disabled={at === 0} aria-label={t('site.photoGallery.prev')}><SiteIcon name="arrowLeft" size={18} /></button>
      <button type="button" className="pfgal__arrow pfgal__arrow--next" onClick={() => go(at + 1)} disabled={at === photos.length - 1} aria-label={t('site.photoGallery.next')}><SiteIcon name="arrowRight" size={18} /></button>
      <span className="pfgal__count" aria-live="polite">{at + 1} / {photos.length}</span>
      <span className="pfgal__dots" aria-hidden="true">{photos.map((src, i) => <i key={src} className={i === at ? 'is-on' : ''} />)}</span>
    </figure>
  )
}

export function SiteDialog({ photo, gallery, alt, position, labelledBy, onClose, children, variant }) {
  const { t } = useI18n()
  const panel = useRef(null)
  const closeBtn = useRef(null)
  useEffect(() => {
    const before = document.activeElement
    closeBtn.current?.focus({ preventScroll: true })
    const unlock = lockScroll()
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
      if (e.key !== 'Tab' || !panel.current) return
      const items = [...panel.current.querySelectorAll(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); unlock(); before?.focus?.() }
  }, [onClose])
  return createPortal(
    <div className={`ssheet2 ${variant ? `ssheet2--${variant}` : ''}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <button type="button" className="ssheet2__scrim" aria-hidden="true" tabIndex={-1} onClick={onClose} />
      <div className="ssheet2__panel" ref={panel}>
        <button ref={closeBtn} type="button" className="ssheet2__close" aria-label={t('site.sheet.close')} onClick={onClose}><SiteIcon name="x" size={22} /></button>
        {gallery?.length > 1 ? <PhotoGallery photos={gallery} alt={alt} /> : <figure className="ssheet2__photo">{photo.src ? <img src={photo.src} width={photo.w} height={photo.h} alt={alt} style={position ? { objectPosition: position } : undefined} /> : <SiteIcon name="helmet" size={80} />}</figure>}
        {children}
      </div>
    </div>,
    document.body,
  )
}

/**
 * A service in full: the explanation, what's included and the prices. Prices always come from the app; "Consulta"
 * when one is missing. "Escríbenos" slides the right column to the contact form ("← Volver" comes back).
 */
export function ServiceSheet({ service, onClose }) {
  const { t, fmtMoney } = useI18n()
  const data = useSiteData()
  const [writing, setWriting] = useState(false) // false | true | a ready message
  const [back, setBack] = useState(false) // coming back from the form: the text slides in from the left
  const write = (msg = true) => { setWriting(msg); setBack(true) }
  // "Más información": WhatsApp with a ready message, or the contact form. The same pair in every lightbox.
  const info = <InfoPills waText={t(`site.wa.${{ classes: 'classes', competitions: 'competitions', boarding: 'boarding', early: 'early', rent: 'rent' }[service.key] || 'general'}`)} onMessage={() => write()} />

  const price = (n) => (n > 0 ? fmtMoney(n) : t('site.sheet.ask'))
  const Row = ({ name, note, value }) => (
    <li className="ssheetrow"><div><b>{name}</b>{note && <em>{note}</em>}</div><span>{value}</span></li>
  )

  let body
  if (service.key === 'classes') {
    body = (
      <Enroll data={data} onWrite={write} initial={service.initial} />
    )
  } else if (service.key === 'boarding') {
    body = (
      <>
        <ul className="slist">
          {['feed', 'daily', 'vet', 'farrier', 'app'].map((k) => (
            <li key={k}><SiteIcon name={{ daily: 'heart', feed: 'hay', vet: 'shield', farrier: 'horseshoe', app: 'phone' }[k]} size={22} /><span>{t(`site.boarding.care.${k}`)}</span></li>
          ))}
        </ul>
        <ul className="ssheet2__rows">
          {data?.prices?.boarding_monthly > 0
            ? <Row name={t('site.sheet.boarding.monthly')} note={t('site.sheet.boarding.monthlyNote')} value={fmtMoney(data.prices.boarding_monthly)} />
            : <Row name={t('site.sheet.boarding.monthly')} note={t('site.sheet.boarding.ask')} />}
        </ul>
        {info}
      </>
    )
  } else if (service.key === 'rent') {
    body = <RentPick data={data} onWrite={write} />
  } else {
    const comp = service.key === 'competitions'
    body = (
      <>
        <ul className="slist">
          {[0, 1, 2, 3].map((i) => (
            <li key={i}><SiteIcon name={comp ? (i === 3 ? 'trophy' : 'jump') : 'check'} size={22} /><span>{t(`site.sheet.${service.key}.items.${i}`)}</span></li>
          ))}
        </ul>
        {info}
      </>
    )
  }

  return (
    <SiteDialog photo={service.photo} alt={service.alt} position={service.position} labelledBy="ssheet2-title" onClose={onClose} variant={['classes', 'rent'].includes(service.key) ? 'classes' : null}>
      {writing ? (
        <div key="form" className="ssheet2__body ssheet2__body--in">
          <ContactForm service={service.key} prefill={typeof writing === 'string' ? writing : null} titleId="ssheet2-title" onBack={() => setWriting(false)} />
        </div>
      ) : (
        <div key="info" className={`ssheet2__body ${['classes', 'rent'].includes(service.key) ? 'ssheet2__body--enroll' : ''} ${back ? 'ssheet2__body--back' : ''}`}>
          {['classes', 'rent'].includes(service.key) ? (
            <div className="ssheet2__head">
              <h2 id="ssheet2-title" className="kinetic is-in">{t(`site.sheet.${service.key}.title`)}</h2>
              <p className="slead">{t(`site.sheet.${service.key}.${service.key === 'rent' ? 'short' : 'text'}`)}</p>
            </div>
          ) : (
            <>
              <h2 id="ssheet2-title" className="kinetic is-in">{t(`site.sheet.${service.key}.title`)}</h2>
              <p className="slead">{t(`site.sheet.${service.key}.text`)}</p>
            </>
          )}
          {body}
        </div>
      )}
    </SiteDialog>
  )
}

/** "¿Dudas?": two compact pills side by side, WhatsApp with a ready message and the contact form. The same pair everywhere. */
export function InfoPills({ waText, onMessage }) {
  const { t } = useI18n()
  return (
    <div className="ssheet2__info">
      <span className="ssheet2__infolabel">{t('site.info.title')}</span>
      <div className="ipills">
        <a className="sbtn sbtn--sage sbtn--pill" {...wa(waText)}><span className="sbtn__in"><SiteIcon name="whatsapp" size={18} /> {t('site.info.whatsapp')}</span></a>
        <button type="button" className="sbtn sbtn--sage sbtn--pill" onClick={onMessage}><span className="sbtn__in"><SiteIcon name="mail" size={18} /> {t('site.info.message')}</span></button>
      </div>
    </div>
  )
}

/** "Mensaje" from Visítanos: the same lightbox with only the contact form. */
export function ContactSheet({ onClose }) {
  const { t } = useI18n()
  const photo = BIG.nose
  return (
    <SiteDialog photo={{ src: photo.small, w: 800, h: 1067 }} alt={t('site.alt.nose')} position={photo.position} labelledBy="ssheet2-title" onClose={onClose}>
      <div className="ssheet2__body"><ContactForm titleId="ssheet2-title" /></div>
    </SiteDialog>
  )
}

/** Renta de caballo in the Clases window's shape: what's included in two compact columns, the three kinds as cards,
 *  and the same sticky footer ("Elegiste … · price" + Quiero rentar → the contact form with the choice written in). */
function RentPick({ data, onWrite }) {
  const { t, fmtMoney } = useI18n()
  const r = (k) => t(`site.sheet.rent.${k}`)
  const prices = data?.prices || {}
  const kinds = [
    { key: 'half', color: 'mustard', icon: 'users', price: prices.rent_half, note: r('halfShort') },
    { key: 'partial', color: 'sage', icon: 'horseshoe', price: prices.rent_partial, note: r('partialShort') },
    { key: 'full', color: 'slate', icon: 'trophy', price: null, note: r('fullShort') },
  ]
  const [kind, setKind] = useState('half')
  const chosen = kinds.find((k) => k.key === kind)
  const price = (k) => (k.price > 0 ? t('site.sheet.rent.perMonth', { price: fmtMoney(k.price) }) : r('fullPrice'))
  return (
    <>
      <div className="enroll enroll--pick">
        <div className="rent__lists">
          <div>
            <p className="elabel">{r('incTitle')}</p>
            <ul className="rent__list">{[0, 1, 2, 3, 4, 5].map((i) => <li key={i}>{r(`incShort.${i}`)}</li>)}</ul>
          </div>
          <div>
            <p className="elabel">{r('excTitle')}</p>
            <ul className="rent__list rent__list--no">{[0, 1, 2].map((i) => <li key={i}>{r(`excShort.${i}`)}</li>)}</ul>
          </div>
        </div>
        <div className="eplans rent__kinds" role="radiogroup" aria-label={r('typesTitle')}>
          {kinds.map((k) => (
            <button key={k.key} type="button" role="radio" aria-checked={kind === k.key} className={`eplan c-${k.color} ${kind === k.key ? 'is-on' : ''}`} onClick={() => setKind(k.key)}>
              <span className="eplan__icon" aria-hidden="true"><SiteIcon name={k.icon} size={24} /></span>
              <b className="rent__name">{r(k.key)}</b>
              <span className="rent__price">{price(k)}</span><span className="rent__note">{k.note}</span>
            </button>
          ))}
        </div>
        <p className="small muted">{r('note')}</p>
      </div>
      <div className="efoot">
        <p className="efoot__what"><span>{t('site.enroll.youChose')}</span><b>{r(kind)} · {price(chosen)}</b></p>
        <button type="button" className="sbtn sbtn--deep efoot__btn" onClick={() => onWrite?.(t('site.enroll.wantMsg', { what: `${r('title')} · ${r(kind)}` }))}>{r('cta')} →</button>
      </div>
    </>
  )
}
