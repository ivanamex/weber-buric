import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { SiteIcon } from '../components/site/Icons.jsx'
import { waLink } from '../components/ui.jsx'
import { todayKey } from '../lib/time.js'
import { PHOTOS, SERVICE_PHOTOS } from './content.js'
import { useSiteData } from './siteData.js'
import { ServiceSheet, SiteDialog } from './ServiceSheet.jsx'
import { DateField } from './DateField.jsx'
import { FloatField } from './FloatField.jsx'

// STEP-115: one window for every "clase muestra" action on the site (hero, ¿Primera vez?, Clases y precios, the
// sticky phone button, inner pages). WhatsApp first; "Prefiero apartar y pagar en línea" opens the Clases window on
// Clase muestra (the online flow, unchanged). Mounted once in SiteLayout.
const EVENT = 'hipico:trial'
export const openTrial = () => window.dispatchEvent(new Event(EVENT))

/** The trial price from the live prices (0 or missing = hidden). */
export function useTrialPrice() {
  const data = useSiteData()
  return data?.prices?.class_trial > 0 ? data.prices.class_trial : null
}

export function TrialSheet() {
  const [mode, setMode] = useState(null) // null | 'trial' | 'pay'
  useEffect(() => {
    const on = () => setMode('trial')
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
  const { t } = useI18n()
  if (mode === 'pay') {
    const ph = SERVICE_PHOTOS.classes
    return <ServiceSheet service={{ key: 'classes', photo: ph, alt: t('site.alt.' + ph.alt), position: ph.position, initial: { tab: 'single', single: 'trial' } }} onClose={() => setMode(null)} />
  }
  if (mode !== 'trial') return null
  return <TrialWindow onClose={() => setMode(null)} onPay={() => setMode('pay')} />
}

function TrialWindow({ onClose, onPay }) {
  const { t, fmtMoney, fmtDate } = useI18n()
  const price = useTrialPrice()
  const [rider, setRider] = useState('')
  const [day, setDay] = useState('')
  const lines = [t('site.wa.trial')]
  if (rider.trim()) lines.push(t('site.trial.waRider', { name: rider.trim() }))
  if (day) lines.push(t('site.trial.waDay', { date: fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long' }) }))
  return (
    <SiteDialog photo={{ src: PHOTOS.rider.src, w: PHOTOS.rider.w, h: PHOTOS.rider.h }} alt={t('site.alt.rider')} position="50% 35%" labelledBy="strial-title" onClose={onClose} variant="trial">
      <div className="ssheet2__body strial">
        <h2 id="strial-title" className="strial__title">{t('site.trial.title')}</h2>
        {price && <p className="strial__price">{fmtMoney(price)} MXN</p>}
        <p className="strial__facts">{t('site.trial.facts')}</p>
        <div className="strial__fields">
          <FloatField label={t('site.trial.rider')} keepLine={false} className="efield">
            <input name="rider" autoComplete="off" value={rider} onChange={(e) => setRider(e.target.value)} maxLength={80} />
          </FloatField>
          <FloatField label={t('site.trial.day')} float keepLine={false} className="efield">
            <DateField name="day" min={todayKey()} value={day} onChange={(e) => setDay(e.target.value)} />
          </FloatField>
        </div>
        <p className="strial__note">{t('site.trial.note')}</p>
        <a className="sbtn sbtn--deep sbtn--lg strial__go" href={waLink(lines.join('\n'))} target="_blank" rel="noopener noreferrer" onClick={() => setTimeout(onClose, 300)}>
          <span className="sbtn__in"><SiteIcon name="whatsapp" size={20} /> {t('site.trial.whatsapp')}</span>
        </a>
        <button type="button" className="slinkarrow strial__pay" onClick={onPay}>{t('site.trial.pay')} <span aria-hidden="true">→</span></button>
      </div>
    </SiteDialog>
  )
}
