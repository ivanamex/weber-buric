import { Link } from 'react-router-dom'
import { useBase } from '../app/Backend.jsx'
import { HorsePicker, PersonPicker } from './Picker.jsx'
import { canRent } from '../data/store.js'
import { HorseTags } from './HorseTags.jsx'
import { HorseAvatar, HorseTag } from './Colors.jsx'
import { lockScroll } from '../lib/scrollLock.js'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { teamPhotoUrl, horsePhotoUrl, horseAge, visiblePhotos, useStore, byId } from '../data/store.js'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { Icon } from './Icon.jsx'
import { Sheet } from './EditKit.jsx'

export const disciplineLabels = (person, t) => (person.disciplines || []).map((d) => t('disciplines.' + d)).join(' · ')

export function Portrait({ path }) {
  return path ? <img className="staff-face" src={teamPhotoUrl(path)} alt="" />
    : <span className="staff-face"><Icon name="helmet" size={21} /></span>
}

function ProfileSheet({ person, horse, close }) {
  const { t, lang, fmtMoney } = useI18n()
  const s = useStore()
  useEffect(() => lockScroll(), [])
  const base = useBase()
  const rentable = canRent(horse, s.settings)
  const item = person || horse
  const age = horse && horseAge(horse)
  const title = person ? (lang === 'en' ? person.titleEn : person.titleEs)
    : [horse.coat, age != null && t('horses.years', { n: age }), horse.level && t('levels.' + horse.level)].filter(Boolean).join(' · ')
  const line = lang === 'en' ? item.taglineEn : item.taglineEs
  const bio = lang === 'en' ? item.bioEn : item.bioEs
  const favorite = horse && byId(s.instructors, horse.favoriteInstructor)
  const photos = person ? [person.photo, person.photoRiding].filter(Boolean).map(teamPhotoUrl)
    : visiblePhotos(horse).slice(0, 2).map(horsePhotoUrl)
  return createPortal(<Sheet title={item.name} onClose={close}>
    <div className="inline-form staff-details">
      {line && <em>{line}</em>}
      {photos.length ? <div className="staff-pair staff-gallery">
        {photos.map((src, i) => <img key={i} src={src} alt={item.name} />)}
      </div> : person ? <Portrait /> : <HorseAvatar horse={horse} size={64} />}
      {horse && <HorseTags horse={horse} />}
      {horse?.groomId && <p>{t(horse.sex === 'mare' ? 'stable.groomedMare' : 'stable.groomed', { name: byId(s.instructors, horse.groomId)?.name })}</p>}
      {rentable && horse.rentTerms && <p>{horse.rentTerms}</p>}
      {horse?.tags?.includes('venta') && <p>{horse.salePrice ? fmtMoney(horse.salePrice) : t('stable.price')}</p>}
      {title && <strong>{title}</strong>}
      {!!person?.disciplines?.length && <p>{disciplineLabels(person, t)}</p>}
      {person?.years != null && <p>{t('team.years')} · {person.years}</p>}
      {bio && <p>{bio}</p>}
      {rentable && s.session.role === 'family' && <Link className="btn btn--primary" onClick={close} to={base + '/familia/eventos?caballo=' + horse.id + '#renta'}>{t('profiles.rentThis')}</Link>}
      {favorite && <p>{t('team.loves', { name: favorite.name })}</p>}
    </div>
  </Sheet>, document.body)
}

function ProfileButton({ person, horse, children, card }) {
  const [open, setOpen] = useState(false)
  if (!person && !horse) return null
  return <>
    <button type="button" className={card ? 'card staff-card' : 'staff-link'} onClick={() => setOpen(true)}>
      {children}
    </button>
    {open && <ProfileSheet person={person} horse={horse} close={() => setOpen(false)} />}
  </>
}

export function Instructor({ person }) {
  return <ProfileButton person={person}><Portrait path={person?.photo} />{person?.name}</ProfileButton>
}

export function AssignedHorse({ horse, own, compact }) {
  return <ProfileButton horse={horse}>{compact
    ? <><HorseAvatar horse={horse} size={28} />{horse?.name}</>
    : <HorseTag horse={horse} own={own} />}</ProfileButton>
}

export function Directory() {
  const { t, lang } = useI18n()
  const { instructors, horses } = useStore()
  const [selected, select] = useState(null)
  const staff = instructors.filter((i) => i.active !== false).sort((a, b) => a.sort - b.sort)
  return <div className="page">
    <h1 className="page__title">{t('team.directory')}</h1>
    <div className="grid2">
      <HorsePicker items={horses} people={staff} resolve={horsePhotoUrl} onPick={(horse) => select({ horse })} />
      <PersonPicker items={staff} resolve={teamPhotoUrl} onPick={(person) => select({ person })} />
    </div>
    {selected && <ProfileSheet {...selected} close={() => select(null)} />}
    {[false, true].map((grooms) => {
      const group = staff.filter((person) => (person.role === 'groom') === grooms)
      return group.length ? <section key={String(grooms)} className="inline-form">
        <h2>{t(grooms ? 'stable.grooms' : 'team.heading')}</h2>
        <div className="staff-grid">
          {group.map((person) => {
            const line = lang === 'en' ? person.taglineEn : person.taglineEs
            return <ProfileButton key={person.id} person={person} card>
              <Portrait path={person.photo} /><strong>{person.name}</strong>
              {line && <em className="small">{line}</em>}
            </ProfileButton>
          })}
        </div>
      </section> : null
    })}
    <h2>{t('schedule.horses')}</h2>
    <div className="staff-grid">
      {horses.map((horse) =>
        <ProfileButton key={horse.id} horse={horse} card>
          <HorseAvatar horse={horse} size={64} /><strong>{horse.name}</strong><HorseTags horse={horse} />
        </ProfileButton>)}
    </div>
  </div>
}

export function ProfileSwitch({ label, checked, onChange }) {
  return <label className="list__row reminders__switch">
    {label}
    <span className="switch"><input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span aria-hidden="true" /></span>
  </label>
}

export function PublicFields({ value, set }) {
  const { t } = useI18n()
  return <>
    {['bioEs', 'bioEn'].map((key) => <label className="field" key={key}><span>{t('team.' + key)}</span>
      <textarea className="input" rows={3} value={value[key] || ''} onChange={(e) => set({ [key]: e.target.value })} />
    </label>)}
    <ProfileSwitch label={t('team.show')} checked={value.public ?? (value.status === 'school')} onChange={(v) => set({ public: v })} />
  </>
}
