import { useI18n } from '../i18n/I18nProvider.jsx'

const fold = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
export const firstLetter = (name) => fold(name).match(/[A-Z]/)?.[0] || '#'

/** An A–Z bar: every letter shown, only those some name starts with can be tapped; tapping the chosen one again clears it. */
export function LetterBar({ names, value, onChange }) {
  const { t } = useI18n()
  const have = new Set(names.map(firstLetter))
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'] // always A to Z; letters no name starts with are greyed out
  if (have.size < 4) return null
  return (
    <div className="letterbar" role="group" aria-label={t('profiles.byLetter')}>
      <button type="button" className={`letterbar__btn ${!value ? 'is-on' : ''}`} aria-pressed={!value} onClick={() => onChange(null)}>{t('profiles.allLetters')}</button>
      {letters.map((l) => (
        <button key={l} type="button" disabled={!have.has(l)} className={`letterbar__btn ${value === l ? 'is-on' : ''}`} aria-pressed={value === l} onClick={() => onChange(value === l ? null : l)}>{l}</button>
      ))}
    </div>
  )
}
