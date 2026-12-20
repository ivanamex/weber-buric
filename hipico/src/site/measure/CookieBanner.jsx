import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { pagePath } from '../routes.js'
import { choose, closeCookies, consentChoice, isReopened, needsAnswer, onConsentChange } from './track.js'

/**
 * STEP-96: a light card bottom-left (clear of the WhatsApp button on the right). Aceptar and Rechazar equally
 * visible, Elegir opens Medición and Publicidad. Shown until the visitor answers; "Cookies" in the footer reopens it.
 */
export default function CookieBanner() {
  const { t, lang } = useI18n()
  const [, setTick] = useState(0)
  const [choosing, setChoosing] = useState(false)
  const [m, setM] = useState(false)
  const [a, setA] = useState(false)
  const box = useRef(null)
  useEffect(() => onConsentChange(() => {
    setTick((n) => n + 1)
    if (isReopened()) { const c = consentChoice(); setM(Boolean(c?.measurement)); setA(Boolean(c?.ads)); setChoosing(true) }
  }), [])
  const open = needsAnswer() || isReopened()
  useEffect(() => {
    if (!open || !isReopened()) return
    const trigger = document.activeElement
    box.current?.focus()
    return () => trigger?.focus()
  }, [open])
  function onKeyDown(e) {
    if (e.key !== 'Escape') return
    if (isReopened()) closeCookies()
    setChoosing(false)
  }
  // STEP-115: on phones the hero keeps its buttons above the card (the card's height as --cookie-h on <html>).
  useEffect(() => {
    const root = document.documentElement
    if (!open || !box.current) { root.style.removeProperty('--cookie-h'); return undefined }
    const ro = new ResizeObserver(([e]) => root.style.setProperty('--cookie-h', `${Math.ceil(e.borderBoxSize?.[0]?.blockSize ?? e.target.offsetHeight)}px`))
    ro.observe(box.current)
    return () => { ro.disconnect(); root.style.removeProperty('--cookie-h') }
  }, [open])
  if (!open) return null
  return (
    <div className="ccookie" role="dialog" aria-modal="false" aria-labelledby="ccookie-title" ref={box} onKeyDown={onKeyDown} tabIndex={-1} data-clarity-mask="True">
      <p className="ccookie__text">
        <strong id="ccookie-title">{t('site.cookies.title')}</strong> {t('site.cookies.body')}{' '}
        <Link to={pagePath('privacy', lang)}>{t('site.cookies.privacy')}</Link>
      </p>
      {choosing && (
        <div className="ccookie__choose">
          <label><input type="checkbox" checked={m} onChange={(e) => setM(e.target.checked)} /> <span><b>{t('site.cookies.measurement')}</b> {t('site.cookies.measurementHint')}</span></label>
          <label><input type="checkbox" checked={a} onChange={(e) => setA(e.target.checked)} /> <span><b>{t('site.cookies.ads')}</b> {t('site.cookies.adsHint')}</span></label>
        </div>
      )}
      <div className="ccookie__actions">
        {choosing
          ? <button type="button" className="sbtn sbtn--deep sbtn--sm" onClick={() => choose(m, a)}><span className="sbtn__in">{t('site.cookies.save')}</span></button>
          : <button type="button" className="sbtn sbtn--deep sbtn--sm" onClick={() => choose(true, true)}><span className="sbtn__in">{t('site.cookies.accept')}</span></button>}
        <button type="button" className="sbtn sbtn--line sbtn--sm" onClick={() => choose(false, false)}><span className="sbtn__in">{t('site.cookies.reject')}</span></button>
        {choosing
          ? <button type="button" className="ccookie__link" onClick={() => choose(true, true)}>{t('site.cookies.acceptAll')}</button>
          : <button type="button" className="ccookie__link" onClick={() => setChoosing(true)}>{t('site.cookies.choose')}</button>}
      </div>
    </div>
  )
}
