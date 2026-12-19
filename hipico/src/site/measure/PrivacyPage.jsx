import { useI18n } from '../../i18n/I18nProvider.jsx'
import { CONTACT } from '../content.js'
import { PRIVACY } from './privacyText.js'
import { openCookies } from './track.js'

/** STEP-96: Aviso de privacidad. */
export default function PrivacyPage() {
  const { t, lang } = useI18n()
  const text = PRIVACY[lang] || PRIVACY.es
  const fill = (s) => s.replace('{address}', CONTACT.address).replace(/\{email\}/g, CONTACT.email)
  return (
    <section className="scontainer sprivacy" aria-labelledby="sprivacy-1">
      <p className="sprivacy__updated">{text.updated}</p>
      {text.sections.map(([h, body], i) => (
        <div key={h} className="sprivacy__part">
          <h2 id={`sprivacy-${i + 1}`}>{h}</h2>
          <p>{fill(body)}</p>
          {i === 3 && <button type="button" className="sbtn sbtn--line sbtn--sm" onClick={openCookies}><span className="sbtn__in">{t('site.cookies.cookies')}</span></button>}
        </div>
      ))}
    </section>
  )
}
