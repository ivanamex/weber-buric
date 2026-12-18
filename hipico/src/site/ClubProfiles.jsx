import { useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { HorsePicker } from '../components/Picker.jsx'
import { HorseTags } from '../components/HorseTags.jsx'
import { Icon } from '../components/Icon.jsx'
import { waLink } from '../components/ui.jsx'
import { useSiteData } from './siteData.js'
import { SiteDialog } from './ServiceSheet.jsx'
import { ContactForm } from './ContactForm.jsx'

const samples = ['club/horse-blaze','club/horse-fence','club/jump-bay','club/jump-grey','club/paddock-herd',
  'club/rider-buckskin','gallery/horse-rope-jungle','horse-beach-standing','horse-beach-running']
const sample = (i) => '/img/' + samples[i % samples.length] + '.webp'

function ProfileCard({ item, open }) {
  const { t } = useI18n()
  const [first, second] = item.photos
  return <button className={'club-tile' + (second ? ' paired' : '')} aria-haspopup="dialog" onClick={() => open(item)}>
    <span className="club-tile__images">
      {first ? <img src={first} alt="" loading="lazy" draggable={false} /> : <Icon name="helmet" size={72} />}
      {second && <picture><source media="(min-width: 768px)" srcSet={second} />
        <img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt="" loading="lazy" draggable={false} /></picture>}
    </span>
    <span className="club-tile__arrow"><span>{t(item.role && item.name !== 'Ro' && item.role !== 'groom' ? 'profiles.meet' : 'profiles.meetHorse')}</span>→</span>
    <span className="club-tile__text">
      {!item.role && <HorseTags horse={item} />}
      <strong>{item.name}</strong>
      {item.title && <small>{item.title}</small>}
      {item.line && <em>{item.line}</em>}
    </span>
  </button>
}

function Details({ item, close, classes }) {
  const { t, fmtMoney } = useI18n()
  const [message, write] = useState('')
  const [first, second] = item.photos
  const sale = item.tags?.includes('venta')
  const action = (key) => <button className="sbtn sbtn--sage" onClick={() => write(t('profiles.' + key + 'Msg', { name: item.name }))}>{t('profiles.' + key)}</button>
  return <SiteDialog photo={{ src: first, w: 800, h: 1000 }} alt={item.name} labelledBy="club-name" onClose={close}>
    {message ? <div className="ssheet2__body">
      <ContactForm titleId="club-name" prefill={message} onBack={() => write('')} />
      <a className="sbtn sbtn--deep" href={waLink(message)}>{t('profiles.write')} · {t('profiles.wa')}</a>
    </div> : <div className="ssheet2__body club-detail">
      {second && <img src={second} alt={item.name} />}
      <h2 className="kinetic is-in" id="club-name">{item.name}</h2>
      <HorseTags horse={item} />
      {item.title && <strong>{item.title}</strong>}
      {item.line && <em>{item.line}</em>}
      {!!item.disciplines?.length && <div className="row wrap gap-sm">{item.disciplines.map((key) =>
        <span className="horse-label c-sage" key={key}>{t('disciplines.' + key)}</span>)}</div>}
      {item.years != null && <p>{t('team.years')} · {item.years}</p>}
      {item.bio && <p>{item.bio}</p>}
      {item.groom && <p>{t('stable.groomed', { name: item.groom })}</p>}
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

function Strip({ horses, open }) {
  const drag = useRef(null)
  return <div className="club-strip" onPointerDown={(e) => {
    if (e.pointerType === 'mouse' && e.button === 0) drag.current = { start: e.clientX, left: e.currentTarget.scrollLeft }
  }} onPointerMove={(e) => {
    const d = drag.current
    if (!d || !e.buttons) return
    const dx = e.clientX - d.start
    if (!d.moved && Math.abs(dx) < 5) return
    d.moved = true
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.style.scrollSnapType = 'none'
    e.currentTarget.scrollLeft = d.left - dx
  }} onLostPointerCapture={(e) => { e.currentTarget.style.scrollSnapType = ''; drag.current = null }}>
    {horses.map((h) => <ProfileCard key={h.id} item={h} open={open} />)}
  </div>
}

export function ClubProfiles({ onClasses }) {
  const { t, lang } = useI18n()
  const data = useSiteData()
  const [item, open] = useState(null)
  const staff = (data?.staff || []).filter((p) => ['owner','instructor'].includes(p.role) || (p.role === 'groom' && p.photo))
    .sort((a,b) => Number(a.role === 'groom') - Number(b.role === 'groom'))
    .map((p) => ({ ...p, photos: [p.photo, p.photoRiding].filter(Boolean), title: lang === 'es' ? p.titleEs : p.titleEn,
      line: lang === 'es' ? p.taglineEs : p.taglineEn, bio: lang === 'es' ? p.bioEs : p.bioEn }))
  const horses = (data?.horses || []).map((h,i) => ({ ...h, title: [h.coat, h.level && t('levels.' + h.level)].filter(Boolean).join(' · '),
    line: lang === 'es' ? h.bioEs : h.bioEn, photos: [h.photos[0] || sample(i*2), h.photos[1] || sample(i*2+1)] }))
  return <>
    {!!staff.length && <section className="club-profiles">
      <h2 className="kinetic is-in">{t('profiles.team')}</h2>
      <div className="club-team">{staff.map((p) => <ProfileCard key={p.id} item={p} open={open} />)}</div>
    </section>}
    {!!horses.length && <section className="club-profiles">
      <h2 className="kinetic is-in">{t('profiles.horses')}</h2>
      <HorsePicker items={horses} placeholder={t('profiles.search')} onPick={open} />
      <Strip horses={horses} open={open} />
    </section>}
    {item && <Details item={item} close={() => open(null)} classes={() => { open(null); onClasses() }} />}
  </>
}
