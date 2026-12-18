import { useI18n } from '../../i18n/I18nProvider.jsx'
import { packSummary } from '../../data/store.js'
import { Icon } from '../../components/Icon.jsx'

/** The family's class package (STEP-83J): classes left across its active packages, shared by everyone in the family. */
export function PackCard({ s, familyId }) {
  const { t, fmtDate } = useI18n()
  const p = packSummary(s, familyId)
  if (!p) return null
  return (
    <div className="card c-plum edge-c packcard">
      <p className="card__label card__eyebrow"><Icon name="horseshoe" size={15} /> {t('pack.title')}</p>
      <p className="packcard__count"><b>{p.left}</b> {t('pack.of', { total: p.total })}</p>
      <p className="small muted">{t('pack.shared', { date: fmtDate(p.expiresOn, { day: 'numeric', month: 'short', year: 'numeric' }) })}</p>
    </div>
  )
}
