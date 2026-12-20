import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { SiteIcon } from '../components/site/Icons.jsx'
import { lockScroll } from '../lib/scrollLock.js'

// Mara's video of the drive to the club (cropped below the map Mara had pasted on top: 464×556, silent, 1 min). Opens over any page of the site; the short
// addresses /como-llegar · /en/directions · /fr/itineraire · /ru/kak-dobratsya land on the visit page with it open.
export const ROUTE_VIDEO = { video: '/video/como-llegar.mp4', poster: '/video/como-llegar.webp', w: 464, h: 556 }
export const ROUTE_PARAM = 'video'
export const ROUTE_VALUE = 'como-llegar'
const SHORT = { es: '/como-llegar', en: '/en/directions', fr: '/fr/itineraire', ru: '/ru/kak-dobratsya' }
const EVENT = 'hipico:route-video'

export const openRouteVideo = () => window.dispatchEvent(new Event(EVENT))

/** The link that opens it: a play icon and "Ver el video del camino (1 min)". */
export function RouteVideoLink({ className = 'slinkarrow', size = 20 }) {
  const { t } = useI18n()
  return (
    <button type="button" className={`${className} sroutebtn`} onClick={openRouteVideo}>
      <SiteIcon name="play" size={size} /> {t('site.route.open')}
    </button>
  )
}

/** Mounted once in SiteLayout: listens for the event and opens on ?video=como-llegar. */
export function RouteVideo() {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const closeRef = useRef(null)
  const from = useRef(null)
  useEffect(() => {
    const on = () => { from.current = document.activeElement; setOpen(true) }
    window.addEventListener(EVENT, on)
    if (new URLSearchParams(window.location.search).get(ROUTE_PARAM) === ROUTE_VALUE) setOpen(true)
    return () => window.removeEventListener(EVENT, on)
  }, [])
  useEffect(() => {
    if (!open) return undefined
    closeRef.current?.focus()
    const unlock = lockScroll()
    const onKey = (e) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); unlock() }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => {
    setOpen(false)
    setCopied(false)
    const u = new URL(window.location.href)
    if (u.searchParams.get(ROUTE_PARAM) === ROUTE_VALUE) { u.searchParams.delete(ROUTE_PARAM); window.history.replaceState(window.history.state, '', u.pathname + u.search + u.hash) }
    from.current?.focus?.()
  }
  if (!open) return null
  const url = window.location.origin + (SHORT[lang] || SHORT.es)
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: t('site.route.title'), url }); return } catch (e) { if (e?.name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(url); setCopied(true) } catch { window.prompt(t('site.route.title'), url) }
  }
  const wa = `https://wa.me/?text=${encodeURIComponent(`${t('site.route.title')} · Hípico Riviera Maya\n${url}`)}`
  return createPortal(
    <div className="slight sroute" role="dialog" aria-modal="true" aria-labelledby="sroute-title">
      <button type="button" className="slight__scrim" aria-hidden="true" tabIndex={-1} onClick={close} />
      <figure className="slight__stage sroute__stage">
        <video src={ROUTE_VIDEO.video} poster={ROUTE_VIDEO.poster} width={ROUTE_VIDEO.w} height={ROUTE_VIDEO.h}
          muted autoPlay playsInline controls preload="auto" aria-labelledby="sroute-title" />
        <figcaption className="sroute__caption">
          <strong id="sroute-title">{t('site.route.title')}</strong>
          <span>{t('site.route.note')}</span>
          <span className="sroute__actions">
            <button type="button" className="sroute__share" onClick={share}><SiteIcon name="share" size={18} /> {copied ? t('site.route.copied') : t('site.route.share')}</button>
            <a className="sroute__share" href={wa} target="_blank" rel="noopener noreferrer"><SiteIcon name="whatsapp" size={18} /> WhatsApp</a>
          </span>
        </figcaption>
      </figure>
      <button ref={closeRef} type="button" className="slight__btn slight__close" aria-label={t('site.gallery.close')} onClick={close}><SiteIcon name="x" size={24} /></button>
    </div>,
    document.body,
  )
}
