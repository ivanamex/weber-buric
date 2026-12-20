import { responsive } from './snapshot.js'
import { useMemo, useState } from 'react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { HorsePicker } from '../components/Picker.jsx'
import { HorseTags } from '../components/HorseTags.jsx'
import { Icon } from '../components/Icon.jsx'
import { waLink } from '../components/ui.jsx'
import { useSiteData } from './siteData.js'
import { SiteDialog } from './ServiceSheet.jsx'
import { ContactForm } from './ContactForm.jsx'
import { sectionId } from './routes.js'

const fold = (text) => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
/** A horse without a public photo shows the drawing of its coat (never another horse's photo). */
export function coatArt(coat) {
  const c = fold(coat)
  const key = /pint|atigr|tobian|overo/.test(c) ? 'pinto' : c.includes('alazan') ? 'alazan' : /tordo|ruano|blanc|gris/.test(c) ? 'tordo'
    : c.includes('negr') ? 'negro' : /bayo|palomin/.test(c) ? 'bayo' : c.includes('castan') ? 'castano' : 'generic'
  return ['/img/horses/illustrations/' + key + '.webp', '/img/horses/illustrations/' + key + '-2.webp']
}
// "Conócela" / "Conócelo": the men on the team (grooms are all men today).
const MALE = new Set(['Ro', 'Nico'])

function ProfileCard({ item, open }) {
  const { t } = useI18n()
  const alt = [item.name, item.title, ...(item.disciplines || []).map(key => t('disciplines.' + key))].filter(Boolean).join(' · ')
  const [first, second] = item.photos
  return <button className={'club-tile' + (second ? ' paired' : '') + (item.drawn ? ' club-tile--drawn' : '')} aria-haspopup="dialog" onClick={() => open(item)}>
    {item.drawn && <span className="club-tile__soon">{t('profiles.photoSoon')}</span>}
    <span className="club-tile__images">
      {first ? <img src={first} {...responsive(first, '(max-width: 699px) 45vw, 340px')} width="600" height="800" alt={alt} loading="lazy" draggable={false} /> : <Icon name="helmet" size={72} />}
      {second && <picture><source media="(min-width: 768px)" srcSet={second} />
        <img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" width="600" height="800" alt={alt} loading="lazy" draggable={false} /></picture>}
    </span>
    <span className="club-tile__arrow"><span>{t(item.role && !MALE.has(item.name) && item.role !== 'groom' ? 'profiles.meet' : 'profiles.meetHorse')}</span>→</span>
    <span className="club-tile__text">
      {!item.role && <HorseTags horse={item} />}
      <strong>{item.name}</strong>
      {item.title && <small>{item.title}</small>}
      {item.line && <em>{item.line}</em>}
    </span>
  </button>
}

function Details({ item, close, classes, staff }) {
  const { t, fmtMoney } = useI18n()
  const [message, write] = useState('')
  const [first] = item.photos
  const sale = item.tags?.includes('venta')
  const action = (key) => <button className="sbtn sbtn--sage" onClick={() => write(t('profiles.' + key + 'Msg', { name: item.name }))}>{t('profiles.' + key)}</button>
  return <SiteDialog photo={{ src: first, w: 800, h: 1000 }} gallery={item.photos} alt={item.name} labelledBy="club-name" onClose={close}>
    {message ? <div className="ssheet2__body">
      <ContactForm titleId="club-name" prefill={message} onBack={() => write('')} />
      <a className="sbtn sbtn--deep" href={waLink(message)}>{t('profiles.write')} · {t('profiles.wa')}</a>
    </div> : <div className="ssheet2__body club-detail">
      <h2 className="kinetic is-in" id="club-name">{item.name}</h2>
      <HorseTags horse={item} />
      {item.title && <strong>{item.title}</strong>}
      {item.line && <em>{item.line}</em>}
      {!!item.disciplines?.length && <div className="row wrap gap-sm">{item.disciplines.map((key) =>
        <span className="horse-label c-sage" key={key}>{t('disciplines.' + key)}</span>)}</div>}
      {item.years != null && <p>{t('team.years')} · {item.years}</p>}
      {item.bio && <p>{item.bio}</p>}
      {item.groom && <p className="club-groom">{(() => { const g = staff.find((p) => p.name === item.groom); return g?.photo
        ? <img className="staff-face" src={g.photo} alt="" /> : <span className="staff-face"><Icon name="helmet" size={20} /></span> })()}
        <span>{t(item.sex === 'mare' ? 'stable.groomedMare' : 'stable.groomed', { name: item.groom })}</span></p>}
      {item.rentable && item.rentTerms && <p>{item.rentTerms}</p>}
      {sale && <strong>{item.salePrice ? fmtMoney(item.salePrice) : t('stable.price')}</strong>}
      <div className="row wrap gap-sm">
        {!item.role && action('interest')}
        {item.rentable && action('rent')}
        {sale && action('buy')}
        {(['instructor','owner'].includes(item.role) || item.tags?.includes('escuela')) &&
          <button className="sbtn sbtn--deep" onClick={classes}>{t(item.role ? 'profiles.lesson' : 'profiles.lessonWith', { name: item.name })}</button>}
      </div>
    </div>}
  </SiteDialog>
}

function Herd({ horses, open }) {
  const { t, lang } = useI18n()
  const [letter, setLetter] = useState('')
  const [all, setAll] = useState(false)
  const initial = (h) => fold(h.name)[0]?.toUpperCase() || '#'
  const letters = useMemo(() => [...new Set(horses.map(initial))].sort((a, b) => a.localeCompare(b, lang)), [horses, lang])
  const shown = horses.filter((h) => (!letter || initial(h) === letter))
  const list = all || letter ? shown : shown.slice(0, 12)
  const chip = (on, label, onClick, key) => <button key={key} type="button" className={'club-chip' + (on ? ' is-on' : '')} aria-pressed={on} onClick={onClick}>{label}</button>
  return <>
    <div className="club-filters">
      <HorsePicker items={horses} placeholder={t('profiles.search')} onPick={open} />
    </div>
    <div className="club-letters" role="group" aria-label={t('profiles.byLetter')}>
      {chip(!letter, t('profiles.allLetters'), () => setLetter(''), 'all')}
      {letters.map((l) => chip(letter === l, l, () => setLetter(letter === l ? '' : l), l))}
    </div>
    <div className="club-grid">{list.map((h) => <ProfileCard key={h.id} item={h} open={open} />)}</div>
    {list.length < shown.length && <button type="button" className="sbtn sbtn--line club-more" onClick={() => setAll(true)}>{t('profiles.seeAll', { n: shown.length })}</button>}
  </>
}

export function ClubProfiles({ onClasses }) {
  const { t, lang, pick } = useI18n()
  const data = useSiteData()
  const [item, open] = useState(null)
  const staff = (data?.staff || []).filter((p) => ['owner','instructor'].includes(p.role) || (['groom','staff'].includes(p.role) && p.photo))
    .sort((a,b) => ({ groom: 2, staff: 1 }[a.role] || 0) - ({ groom: 2, staff: 1 }[b.role] || 0))
    .map((p) => ({ ...p, photos: [p.photo, p.photoRiding].filter(Boolean), title: pick(p, 'title'),
      line: pick(p, 'tagline'), bio: pick(p, 'bio') }))
  const horses = (data?.horses || []).map((h) => ({ ...h, title: [h.coat, h.level && t('levels.' + h.level)].filter(Boolean).join(' · '),
    subtitle: h.coat || '', line: pick(h, 'bio'), drawn: !h.photos?.length,
    photos: h.photos?.length ? h.photos.slice(0, 2) : coatArt(h.coat) }))
    // STEP-115: horses with a real photo first, then the drawings ("Foto pronto"); A–Z inside each group.
    .sort((a, b) => (a.drawn - b.drawn) || String(a.name ?? '').localeCompare(String(b.name ?? ''), lang))
  return <>
    {!!staff.length && <section className="club-profiles" id={sectionId('team', lang)} aria-labelledby="team-title">
      <h2 className="kinetic is-in" id="team-title">{t('profiles.team')}</h2>
      <div className="club-team">{staff.map((p, i) => <div className="club-team__slot" key={p.id} style={{ '--i': i }}><ProfileCard item={p} open={open} /></div>)}</div>
    </section>}
    {!!horses.length && <section className="club-profiles" id={sectionId('horses', lang)} aria-labelledby="horses-title">
      <h2 className="kinetic is-in" id="horses-title">{t('profiles.horsesTitle', { n: horses.length })}</h2>
      <p className="slead club-profiles__lead">{t('profiles.horsesLead', { n: horses.length })}</p>
      <Herd horses={horses} open={open} />
    </section>}
    {item && <Details item={item} staff={staff} close={() => open(null)} classes={() => { open(null); onClasses() }} />}
  </>
}
