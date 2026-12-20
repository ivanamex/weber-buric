import { Link } from 'react-router-dom'
import { responsive } from './snapshot.js'
import { ClubProfiles } from './ClubProfiles.jsx'
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { SiteIcon } from '../components/site/Icons.jsx'
import { LivePhone } from '../components/LivePhone.jsx'
import { waLink } from '../components/ui.jsx'
import { todayKey } from '../lib/time.js'
import { AppButton } from './SiteLayout.jsx'
import { ClubPhoto, Kinetic, Letters, reducedMotion, useNearby } from './motion.jsx'
import { SECTIONS, sectionId, pages } from './routes.js'
import { CLIPS, CONTACT, HERO_SCENES, PHOTOS, SERVICE_PHOTOS, mapDirections, mapEmbed } from './content.js'
import { PageHoofprints } from './Hoofprints.jsx'
import { planList, useSiteData } from './siteData.js'
import { FilmStrip } from './Gallery.jsx'
import { ROUTE_VIDEO, RouteVideoLink, openRouteVideo } from './RouteVideo.jsx'
import { ContactSheet, InfoPills, ServiceSheet } from './ServiceSheet.jsx'
import { PACKS } from './Enroll.jsx'
import { openTrial, useTrialPrice } from './TrialSheet.jsx'

const wa = (text) => ({ href: waLink(text), target: '_blank', rel: 'noopener noreferrer' })
const RATE = 0.75 // every clip plays in a soft slow motion
const saveData = () => typeof navigator !== 'undefined' && navigator.connection?.saveData === true
const stillOnly = () => reducedMotion() || saveData() ||
  (window.matchMedia('(max-width: 767px)').matches && (['slow-2g', '2g', '3g'].includes(navigator.connection?.effectiveType) || navigator.connection?.downlink < 2))

function MoreLink({ topic }) {
  const { t, lang } = useI18n()
  const page = pages.find(p => p.key === topic)
  return page && <Link className="slinkarrow topic-more" to={page[lang].path} aria-label={t('site.pages.details') + ' · ' + page[lang].label}>
    {t('site.pages.details')} <span aria-hidden="true">→</span>
  </Link>
}

/** A section. `rail`: the side number and name ("01 El club"), sticky on a computer while the section scrolls. */
function Sec({ k, className = '', rail = false, after = null, children }) {
  const { t, lang } = useI18n()
  const n = SECTIONS.find((x) => x.key === k)?.n
  return (
    <section id={sectionId(k, lang)} className={`sec ${className}`} data-tone="light" aria-labelledby={`${k}-title`}>
      <div className={`scontainer ${rail ? 'sec__in' : ''}`}>
        {rail && <p className="srail" aria-hidden="true"><b>{n}</b>{t(`site.rail.${k}`)}</p>}
        <div className="sec__body">{children}<MoreLink topic={k === 'services' ? 'classes' : k} /></div>
      </div>
      {after}
    </section>
  )
}

/** Pattern B: the media on one side (7/12), the text on the other (5/12). */
function Split({ media, side = 'left', bare = false, children }) {
  return (
    <div className={`ssplit ssplit--${side}`}>
      <figure className={`ssplit__media ${bare ? 'ssplit__media--bare' : ''}`} data-reveal="">{media}</figure>
      <div className="ssplit__text">{children}</div>
    </div>
  )
}

/** A muted clip that loops only while it's on screen. Reduced motion or Save-Data: the poster only. */
function Clip({ clip, className = '', alt = '' }) {
  const ref = useRef(null)
  const nearby = useNearby(ref)
  const still = !nearby || stillOnly()
  useEffect(() => {
    const v = ref.current
    if (still || !v) return undefined
    v.playbackRate = RATE
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { v.playbackRate = RATE; v.play().catch(() => {}) } else v.pause()
    }, { threshold: 0.15 })
    io.observe(v)
    return () => { io.disconnect(); v.pause() }
  }, [still])
  if (still) return <img ref={ref} className={className} src={clip.poster} {...responsive(clip.poster, '(max-width: 900px) 100vw, 60vw')} alt={alt} width={clip.w} height={clip.h} loading="lazy" decoding="async" />
  return (
    <video ref={ref} className={className} muted playsInline loop preload="metadata" poster={clip.poster}
      width={clip.w} height={clip.h} aria-label={alt || undefined} aria-hidden={alt ? undefined : 'true'}>
      <source src={clip.video} type="video/mp4" />
    </video>
  )
}

/** Pony Friday is the last Friday of each month: the next one from today. */
export function nextPonyFriday(today = todayKey()) {
  let [y, m] = today.split('-').map(Number)
  for (let i = 0; i < 3; i++) {
    const last = new Date(Date.UTC(y, m, 0))
    last.setUTCDate(last.getUTCDate() - ((last.getUTCDay() + 2) % 7))
    const key = last.toISOString().slice(0, 10)
    if (key >= today) return key
    m += 1
    if (m > 12) { m = 1; y += 1 }
  }
  return null
}

/**
 * The hero: the three clips full-bleed, one after the other (each as long as its clip at 0.75×, then a 1 s
 * cross-fade). Only the playing clip and the next one load. No scene buttons: the clips simply follow each other.
 */
function Hero() {
  const { t, lang, fmtMoney } = useI18n()
  const trialPrice = useTrialPrice()
  const [on, setOn] = useState(0)
  const [still, setStill] = useState(true)
  const [visible, setVisible] = useState(true)
  const videos = useRef([])
  const root = useRef(null)
  useEffect(() => {
    if (stillOnly()) return
    const play = () => setStill(false)
    if (document.readyState === 'complete') play()
    else window.addEventListener('load', play, { once: true })
    return () => window.removeEventListener('load', play)
  }, [])
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    const v = videos.current[on]
    if (still || !v) return undefined
    if (!visible) { v.pause(); return undefined }
    v.playbackRate = RATE
    v.play().catch(() => {})
    // Only now fetch the next clip, so the first load stays small.
    const warm = setTimeout(() => {
      const n = videos.current[(on + 1) % HERO_SCENES.length]
      if (n && n.preload !== 'auto') { n.preload = 'auto'; n.load() }
    }, 1200)
    // Start the cross-fade 1 s before the clip ends, so the next scene is already there.
    const tick = () => {
      if (v.duration && v.currentTime >= v.duration - 1 * RATE) setOn((i) => (i + 1) % HERO_SCENES.length)
    }
    const next = () => setOn((i) => (i + 1) % HERO_SCENES.length)
    v.addEventListener('timeupdate', tick)
    v.addEventListener('ended', next)
    return () => { clearTimeout(warm); v.removeEventListener('timeupdate', tick); v.removeEventListener('ended', next) }
  }, [on, still, visible])
  // Once the cross-fade is over, the other scenes stop and rewind.
  useEffect(() => {
    const id = setTimeout(() => videos.current.forEach((v, i) => {
      if (v && i !== on) { v.pause(); v.currentTime = 0 }
    }), 1100)
    return () => clearTimeout(id)
  }, [on])
  return (
    <section className="shero" data-tone="dark" aria-label={t('site.hero.label')} ref={root}>
      <div className="shero__media">
        {HERO_SCENES.map((sc, i) => (
          <div key={sc.key} className={`shero__scene ${i === on ? 'is-on' : ''}`} aria-hidden={i === on ? undefined : 'true'}>
            {still ? i === 0 && (
              <img src={sc.poster} {...responsive(sc.poster, '100vw')} alt={t(`site.hero.scenes.${sc.key}.alt`)} width="1280" height="700" decoding="async"
                loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : undefined} />
            ) : (
              <video ref={(el) => { videos.current[i] = el }} muted playsInline poster={sc.poster}
                preload={i === 0 ? 'auto' : 'none'} aria-label={t(`site.hero.scenes.${sc.key}.alt`)}>
                <source src={sc.video} type="video/mp4" />
              </video>
            )}
          </div>
        ))}
      </div>
      <div className="shero__scrim" aria-hidden="true" />
      <div className="scontainer shero__inner">
        <div className="shero__text">
          <Letters text={t('site.hero.title')} className="shero__title" />
          <p className="shero__sub">{t('site.hero.sub')}</p>
          <div className="shero__ctas">
            <button type="button" className="sbtn sbtn--deep sbtn--lg" aria-haspopup="dialog" onClick={openTrial}><span className="sbtn__in"><SiteIcon name="calendar" size={20} /> {trialPrice ? t('site.trial.heroBtn', { price: fmtMoney(trialPrice) }) : t('site.ctaTrial')}</span></button>
            <a className="sbtn sbtn--sage sbtn--lg" href={`#${sectionId('classes', lang)}`}>{t('site.hero.prices')}</a>
          </div>
        </div>
      </div>
    </section>
  )
}

/** STEP-115: ¿Primera vez en la pista? Every answer a first-time family needs, then one button (the trial window). */
function FirstTime() {
  const { t, fmtMoney } = useI18n()
  const price = useTrialPrice()
  const ph = SERVICE_PHOTOS.early
  return (
    <section className="sec sfirst" data-tone="light" aria-labelledby="first-title">
      <div className="scontainer sfirst__grid">
        <div className="sfirst__text">
          <Kinetic id="first-title" text={t('site.first.title')} />
          <p className="slead">{t('site.first.text')}</p>
          <ul className="sfirst__facts">
            {price && <li><b>{fmtMoney(price)} MXN</b></li>}
            <li>{t('site.first.length')}</li>
            <li>{t('site.first.age')}</li>
          </ul>
          <button type="button" className="sbtn sbtn--deep sbtn--lg" aria-haspopup="dialog" onClick={openTrial}><span className="sbtn__in"><SiteIcon name="calendar" size={20} /> {t('site.first.cta')}</span></button>
        </div>
        <figure className="sfirst__photo" data-reveal="">
          <img src={ph.src} {...responsive(ph.src, '(max-width: 900px) 100vw, 45vw')} width={ph.w} height={ph.h} alt={t('site.alt.' + ph.alt)} loading="lazy" decoding="async" style={{ objectPosition: ph.position }} />
        </figure>
      </div>
    </section>
  )
}

// White cards with a colored top edge and a tinted icon tile; hover fills them with their color glass.
const BOXES = [
  { key: 'camps', color: 'mustard', icon: 'tent', kids: true },
  { key: 'pony', color: 'terracotta', icon: 'pony', kids: true },
  { key: 'parties', color: 'plum', icon: 'balloons', kids: true },
  { key: 'coaching', color: 'slate', icon: 'heartHand' },
]

/** Qué hacemos: four photo cards (each opens its lightbox) and four colourful boxes (each opens WhatsApp). */
function Services({ onOpen }) {
  const { t, fmtDate } = useI18n()
  const data = useSiteData()
  const pony = nextPonyFriday()
  const camp = (data?.events || []).find((e) => e.type === 'camp')
  const cards = [
    { key: 'classes', title: t('site.services.classes.title'), text: t('site.services.classes.card') },
    { key: 'competitions', title: t('site.services.competitions.title'), text: t('site.services.competitions.text') },
    { key: 'boarding', title: t('site.services.boarding.title'), text: t('site.services.boarding.text') },
    { key: 'early', title: t('site.services.early.title'), text: t('site.services.early.text') },
  ]
  const box = {
    camps: { title: t('site.boxes.camps.title'), go: camp ? t('site.boxes.camps.next', { date: fmtDate(camp.startDate, { day: 'numeric', month: 'long' }) }) : t('site.boxes.camps.go'), wa: t('site.wa.camps') },
    pony: { title: 'Pony Friday', go: pony ? t('site.boxes.pony.go', { date: fmtDate(pony, { day: 'numeric', month: 'long' }) }) : t('site.community.pony.cta'), wa: t('site.wa.pony') },
    parties: { title: t('site.boxes.parties.title'), go: t('site.boxes.parties.go'), wa: t('site.wa.parties') },
    coaching: { title: t('site.services.coaching.title'), go: t('site.boxes.coaching.go'), wa: t('site.wa.coaching') },
  }
  const boxEl = (b) => (
    <a key={b.key} className={`sbox c-${b.color}`} {...wa(box[b.key].wa)} data-reveal="">
      <span className="sbox__tile"><SiteIcon name={b.icon} size={28} className="sbox__icon" /></span>
      <h3>{box[b.key].title}</h3>
      <p>{t(`site.boxes.${b.key}.text`)}</p>
      <small>{box[b.key].go} <span className="sbox__arrow" aria-hidden="true">→</span></small>
    </a>
  )
  return (
    <Sec k="services" rail>
      <div className="shead">
        <Kinetic id="services-title" text={t('site.services.title')} />
        <p className="slead">{t('site.services.lead')}</p>
      </div>
      <div className="scards">
        {cards.map((c) => {
          const ph = SERVICE_PHOTOS[c.key]
          return (
            <button key={c.key} type="button" className={`scard scard--${c.key}`} data-reveal="" aria-haspopup="dialog"
              aria-label={t('site.services.open', { name: c.title })} onClick={() => onOpen({ key: c.key, photo: ph, alt: t(`site.alt.${ph.alt}`), position: ph.position })}>
              <img src={ph.src} {...responsive(ph.src, '(max-width: 700px) 46vw, 320px')} width={ph.w} height={ph.h} alt={t('site.alt.' + ph.alt)} loading="lazy" decoding="async" style={{ objectPosition: ph.position }} />
              <span className="scard__plus" aria-hidden="true">+</span>
              <span className="scard__text"><span className="scard__title">{c.title}</span><span>{c.text}</span><span className="scard__more">{t('site.services.more')} →</span></span>
            </button>
          )
        })}
      </div>
      <div className="sboxes sboxes--grouped">
        <div className="sboxes__kids" role="group" aria-labelledby="kids-title">
          <h3 id="kids-title" className="sboxes__h">{t('site.boxes.kidsTitle')}</h3>
          <div className="sboxes__row">{BOXES.filter((b) => b.kids).map(boxEl)}</div>
        </div>
        <div className="sboxes__solo">{BOXES.filter((b) => !b.kids).map(boxEl)}</div>
      </div>
    </Sec>
  )
}

/** Competencias, free: text on the left, the hooves clip on the right, the big rosette over the clip's corner. */
function Competitions({ onOpen }) {
  const { t } = useI18n()
  const ph = SERVICE_PHOTOS.competitions
  return (
    <Sec k="competitions" rail className="scomp2">
      <div className="scomp2__grid">
        <div className="scomp2__text">
          <Kinetic id="competitions-title" text={t('site.competitions.title')} />
          <p className="slead">{t('site.competitions.lead')}</p>
          <div className="sctas">
            <a className="sbtn sbtn--deep" {...wa(t('site.wa.competitions'))}><span className="sbtn__in">{t('site.competitions.cta')}</span></a>
            <button type="button" className="sbtn sbtn--sage" aria-haspopup="dialog"
              onClick={() => onOpen({ key: 'competitions', photo: ph, alt: t(`site.alt.${ph.alt}`), position: ph.position })}>{t('site.competitions.more')}</button>
          </div>
        </div>
        <figure className="scomp2__video" data-reveal="">
          <Clip clip={CLIPS.hooves} alt={t('site.alt.hooves')} />
          <span className="scomp2__tag" aria-hidden="true"><SiteIcon name="play" size={14} /> {t('site.competitions.video')}</span>
        </figure>
        <div className="scomp2__champ">
          <div>
            <h3>{t('site.competitions.champion.title')}</h3>
            <p>{t('site.competitions.champion.text')}</p>
          </div>
          <figure className="scomp2__rosette" data-reveal=""><ClubPhoto photo={PHOTOS.rosette} alt={t('site.alt.rosette')} position="50% 40%" /></figure>
        </div>
      </div>
    </Sec>
  )
}

/** Equinoterapia: the grooming clip left, the text right, on the same background as the rest of the page. */
function Therapy() {
  const { t } = useI18n()
  return (
    <Sec k="therapy" rail>
      <Split media={<Clip clip={CLIPS.grooming} alt={t('site.alt.grooming')} />}>
        <span className="spill">{t('site.tagSoon')}</span>
        <Kinetic id="therapy-title" text={t('site.therapy.title')} />
        <p className="slead">{t('site.therapy.lead')}</p>
        <a className="sbtn sbtn--deep" {...wa(t('site.wa.therapy'))}><span className="sbtn__in">{t('site.therapy.cta')}</span></a>
        <p className="small snote--soft">{t('site.therapy.footnote')}</p>
      </Split>
    </Sec>
  )
}

/** Pensión y caballos, as it was: the care list, the button, horses for sale; the herd clip right. */
function Boarding({ onOpen }) {
  const { t, lang } = useI18n()
  const data = useSiteData()
  const horses = data?.sales || []
  return (
    <Sec k="boarding" rail>
      <Split side="right" media={<Clip clip={CLIPS.herd} alt={t('site.alt.paddock')} />}>
        <Kinetic id="boarding-title" text={t('site.boarding.title')} />
        <p className="slead"><strong className="slead__lead">{t('site.boarding.introLead')}</strong> {t('site.boarding.intro')}</p>
        <ul className="slist">
          {['feed', 'daily', 'vet', 'farrier', 'app'].map((k) => (
            <li key={k}><SiteIcon name={{ daily: 'heart', feed: 'hay', vet: 'shield', farrier: 'horseshoe', app: 'phone' }[k]} size={22} /><span>{t(`site.boarding.care.${k}`)}</span></li>
          ))}
        </ul>
        <div className="ssheet2__ctas">
          <a className="sbtn sbtn--deep" {...wa(t('site.wa.boarding'))}><span className="sbtn__in">{t('site.boarding.cta')}</span></a>
          <button type="button" className="sbtn sbtn--line" onClick={() => onOpen({ key: 'rent', photo: SERVICE_PHOTOS.rent, alt: t('site.sheet.rent.title'), position: SERVICE_PHOTOS.rent.position })}><span className="sbtn__in">{t('site.boarding.rentCta')}</span></button>
        </div>
        <div className="ssales" id={sectionId('sales', lang)}>
          {horses.length > 0 && (
            <ul className="shorses" aria-label={t('site.sales.title')}>
              {horses.map((h) => (
                <li key={h.id}>
                  <span className="shorses__photo">
                    {h.photo ? <img src={h.photo} alt={t('site.sales.photoAlt', { name: h.name })} loading="lazy" decoding="async" width="160" height="120" /> : <SiteIcon name="horseshoe" size={30} />}
                  </span>
                  <span className="shorses__text">
                    <strong>{h.name}</strong>
                    <small>{[h.age != null && t('site.sales.age', { n: h.age }), h.level && t(`levels.${h.level}`), h.breed].filter(Boolean).join(' · ')}</small>
                  </span>
                  <a className="shorses__ask" {...wa(t('site.wa.horse', { name: h.name }))} aria-label={t('site.sales.askAbout', { name: h.name })}><SiteIcon name="whatsapp" size={22} /></a>
                </li>
              ))}
            </ul>
          )}
          <a className="slinkarrow" {...wa(t('site.wa.horses'))}>{t('site.sales.looking')} <SiteIcon name="arrowRight" size={18} /></a>
        </div>
      </Split>
    </Sec>
  )
}

/** Comunidad: the title, then the film strip across the whole width. */
function Families() {
  const { t } = useI18n()
  return (
    <Sec k="community" rail className="sfamilies" after={<FilmStrip />}>
      <div className="shead shead--inline">
        <Kinetic id="community-title" text={t('site.community.title')} />
        <p className="snote--soft sdrag" aria-hidden="true">{t('site.families.drag')}</p>
      </div>
    </Sec>
  )
}

const APP_STEPS = [
  { key: 'confirm', icon: 'calendar' },
  { key: 'plan', icon: 'horseshoe' },
  { key: 'pay', icon: 'phone' },
]

/** La app, as it was: the whole phone (showing Inicio) left, the 3 points and the button right. */
function TheApp() {
  const { t } = useI18n()
  return (
    <Sec k="app" rail>
      <Split bare media={<div className="sapp__phone"><LivePhone src="/vista?control" /></div>}>
        <Kinetic id="app-title" text={t('site.app.title')} />
        <ul className="sapp__flow">
          {APP_STEPS.map((s) => (
            <li key={s.key} data-reveal="">
              <span className="sapp__icon"><SiteIcon name={s.icon} size={26} /></span>
              <div>
                <h3>{t(`site.app.steps.${s.key}.title`)}</h3>
                <p>{t(`site.app.steps.${s.key}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
        <AppButton className="sbtn--lg">{t('site.app.cta')}</AppButton>
      </Split>
    </Sec>
  )
}

/** Te esperamos en Paamul: the map full width and flat; the address, contact and the "¿Dudas?" pills (WhatsApp, the form) on a parchment panel on it. */
export function VisitPage() {
  const [writing, setWriting] = useState(false)
  return <>
    <VisitFull onWrite={() => setWriting(true)} />
    {writing && <ContactSheet onClose={() => setWriting(false)} />}
  </>
}

/** STEP-113: /visitanos. "Fácil de llegar" (three steps + the route video's thumbnail), then the contact panel
 *  beside a smaller map. The drive times sit in the page's header (InnerPage, VISIT_TIMES). */
function VisitFull({ onWrite }) {
  const { t, lang } = useI18n()
  return (
    <section id={sectionId('visit', lang)} className="scontainer svisitp" aria-labelledby="visit-title">
      <div className="svisitp__route">
        <button type="button" className="svisitp__thumb" onClick={openRouteVideo} aria-label={t('site.route.open')}>
          <img src={ROUTE_VIDEO.poster} width={ROUTE_VIDEO.w} height={ROUTE_VIDEO.h} alt={t('site.route.title')} loading="lazy" />
          <span className="svisitp__play" aria-hidden="true"><SiteIcon name="play" size={28} /></span>
          <span className="svisitp__len">1:01</span>
        </button>
        <div className="svisitp__how">
          <h2 className="svisitp__h">{t('site.visitPage.howTitle')}</h2>
          <ol className="svisitp__steps">
            {[1, 2, 3].map((n) => <li key={n}><span className="svisitp__n">{n}</span><span>{t(`site.visitPage.step${n}`)}</span></li>)}
          </ol>
          <p className="svisitp__doubt">{t('site.visitPage.doubt')}</p>
          <div className="svisitp__btns">
            <button type="button" className="sbtn sbtn--deep" onClick={openRouteVideo}><span className="sbtn__in"><SiteIcon name="play" size={18} />{t('site.visitPage.watch')}</span></button>
            <a className="sbtn sbtn--line" href={mapDirections} target="_blank" rel="noopener noreferrer"><span className="sbtn__in"><SiteIcon name="map" size={18} />{t('site.visitPage.maps')}</span></a>
          </div>
        </div>
      </div>
      <div className="svisitp__contact">
        <div className="svisitp__panel">
          <Kinetic id="visit-title" text={t('site.visit.title')} />
          <ul className="slist">
            <li><SiteIcon name="pin" size={22} /><span>{CONTACT.address}</span></li>
            {CONTACT.hours && <li><SiteIcon name="clock" size={22} /><span>{CONTACT.hours}</span></li>}
            <li><SiteIcon name="call" size={22} /><a href={CONTACT.phoneHref}>{CONTACT.phone}</a></li>
            <li><SiteIcon name="mail" size={22} /><a className="break" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
            <li><SiteIcon name="instagram" size={22} /><a href={CONTACT.instagram} target="_blank" rel="noopener noreferrer">{CONTACT.instagramHandle}</a></li>
          </ul>
          <InfoPills waText={t('site.wa.general')} onMessage={onWrite} />
        </div>
        <div className="svisitp__map">
          <iframe src={mapEmbed} title={t('site.mapTitle')} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
      </div>
    </section>
  )
}

function Visit({ onWrite, standalone }) {
  const { t, lang } = useI18n()
  return (
    <section id={sectionId('visit', lang)} className="sec svisit2" data-tone="light" aria-labelledby="visit-title">
      <div className="scontainer svisit2__inner">
        <div className="svisit2__panel">
          <Kinetic id="visit-title" text={t('site.visit.title')} />
          <ul className="slist">
            <li><SiteIcon name="pin" size={22} /><span>{CONTACT.address}</span></li>
            {CONTACT.hours && <li><SiteIcon name="clock" size={22} /><span>{CONTACT.hours}</span></li>}
            <li><SiteIcon name="call" size={22} /><a href={CONTACT.phoneHref}>{CONTACT.phone}</a></li>
            <li><SiteIcon name="mail" size={22} /><a className="break" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
            <li><SiteIcon name="instagram" size={22} /><a href={CONTACT.instagram} target="_blank" rel="noopener noreferrer">{CONTACT.instagramHandle}</a></li>
          </ul>
          <InfoPills waText={t('site.wa.general')} onMessage={onWrite} />
          <a className="slinkarrow" href={mapDirections} target="_blank" rel="noopener noreferrer"><SiteIcon name="map" size={20} /> {t('site.directions')}</a>
          <RouteVideoLink />
          {!standalone && <MoreLink topic="visit" />}
        </div>
        <div className="svisit2__map">
          <iframe src={mapEmbed} title={t('site.mapTitle')} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
      </div>
    </section>
  )
}

/** 01 Clases y precios: plans, packages and single classes with their prices, each card with a button that opens
 *  the Clases lightbox on that choice. Mara's numbers (STEP-83E), nothing worked out here. */
function Prices({ onOpen, onWrite }) {
  const { t, fmtMoney } = useI18n()
  const data = useSiteData()
  const prices = data?.prices || {}
  const plans = planList(prices)
  const money = (n) => (n > 0 ? fmtMoney(n) : t('site.sheet.ask'))
  const photo = SERVICE_PHOTOS.classes
  const open = (initial) => onOpen({ key: 'classes', photo, alt: t('site.alt.' + photo.alt), position: photo.position, initial })
  const singles = [
    { key: 'trial', name: t('site.enroll.trialName'), note: t('site.prices.trialNote'), amount: prices.class_trial },
    { key: 'single', name: t('site.enroll.singleName'), note: t('site.enroll.singleNote'), amount: prices.class_single },
    { key: 'intro', name: t('site.enroll.introName'), note: t('site.enroll.introNote'), amount: prices.class_intro },
    { key: 'private', name: t('site.enroll.privateName'), note: t('site.enroll.privateNote'), amount: prices.class_private },
  ]
  const Row = ({ name, note, value, tag, onClick }) => (
    <li><button type="button" className="prow" onClick={onClick}>
      <span className="prow__name"><b>{name}</b>{tag && <em className="prow__tag">{tag}</em>}{note && <small>{note}</small>}</span>
      <span className="prow__price">{value}</span>
    </button></li>
  )
  return (
    <Sec k="classes" rail>
      <div className="shead">
        <Kinetic id="classes-title" text={t('site.prices.title')} />
        <p className="slead">{t('site.prices.lead')}</p>
      </div>
      <div className="pcols">
        <article className="pcol c-mustard">
          <h3 className="pcol__title"><SiteIcon name="trophy" size={24} />{t('site.enroll.tabPlan')}</h3>
          <ul className="prows">
            {plans.map((p) => <Row key={p.classes} name={t('site.sheet.classes.plan', { n: p.classes })} note={t('site.prices.perWeek', { n: p.classes / 4 })}
              tag={p.classes === 12 ? t('planCard.popular') : null} value={<>{money(p.price)}<small>{t('site.enroll.perMonth')}</small></>} onClick={() => open({ tab: 'plan', plan: p.classes })} />)}
          </ul>
          <p className="pcol__note">{t('site.prices.planNote', { price: fmtMoney(prices.enrollment_yearly || 0) })}</p>
          <button type="button" className="sbtn sbtn--deep pcol__cta" onClick={() => open({ tab: 'plan', plan: 12 })}><span className="sbtn__in">{t('site.prices.planCta')}</span></button>
        </article>
        <article className="pcol c-sage">
          <h3 className="pcol__title"><SiteIcon name="horseshoe" size={24} />{t('site.enroll.tabPacks')}</h3>
          <ul className="prows">
            {PACKS.map((p) => <Row key={p.n} name={t('site.enroll.packName', { n: p.n })} note={t('site.prices.perClass', { per: fmtMoney(p.per) })}
              value={money(prices[`pack_${p.n}`])} onClick={() => open({ tab: 'packs', pack: p.n })} />)}
          </ul>
          <p className="pcol__note">{t('site.prices.packNote')}</p>
          <button type="button" className="sbtn sbtn--line pcol__cta" onClick={() => open({ tab: 'packs', pack: 20 })}><span className="sbtn__in">{t('site.prices.buy')}</span></button>
        </article>
        <article className="pcol c-slate">
          <h3 className="pcol__title"><SiteIcon name="helmet" size={24} />{t('site.enroll.tabSingle')}</h3>
          <ul className="prows">
            {singles.map((o) => <Row key={o.key} name={o.name} note={o.note} tag={o.key === 'trial' ? t('site.prices.start') : null}
              value={money(o.amount)} onClick={() => (o.key === 'trial' ? openTrial() : open({ tab: 'single', single: o.key }))} />)}
          </ul>
          <p className="pcol__note">{t('site.prices.singleNote')}</p>
          <button type="button" className="sbtn sbtn--line pcol__cta" aria-haspopup="dialog" onClick={openTrial}><span className="sbtn__in">{t('site.prices.trialCta')}</span></button>
        </article>
      </div>
      <div className="pask">
        <div className="pask__text">
          <p className="pask__title">{t('site.prices.askTitle')}</p>
          <p className="pask__lead">{t('site.prices.askLead')}</p>
        </div>
        <div className="pask__opts">
          <a className="pask__opt c-sage" {...wa(t('site.wa.classes'))}><span className="pask__icon"><SiteIcon name="whatsapp" size={22} /></span><span><b>WhatsApp</b><small className="pask__num">{CONTACT.phone}</small></span></a>
          <button type="button" className="pask__opt c-mustard" onClick={onWrite}><span className="pask__icon"><SiteIcon name="mail" size={22} /></span><span><b>{t('site.prices.write')}</b><small>{t('site.prices.writeNote')}</small></span></button>
        </div>
      </div>
    </Sec>
  )
}

export default function OnePage() {
  const { t } = useI18n()
  const classes = SERVICE_PHOTOS.classes
  const [prints, setPrints] = useState(false)
  useEffect(() => {
    const show = () => setPrints(true)
    if (window.scrollY || window.matchMedia('(pointer:fine)').matches) show()
    else window.addEventListener('scroll', show, { once: true, passive: true })
    return () => window.removeEventListener('scroll', show)
  }, [])
  const [sheet, setSheet] = useState(null)
  const [writing, setWriting] = useState(false)
  return (
    <>
      {prints && <PageHoofprints />}
      <Hero />
      <FirstTime />
      <Prices onOpen={setSheet} onWrite={() => setWriting(true)} />
      <Services onOpen={setSheet} />
      <Competitions onOpen={setSheet} />
      <ClubProfiles onClasses={() => setSheet({ key: 'classes', photo: classes, alt: t('site.alt.' + classes.alt), position: classes.position })} />
      <Therapy />
      <Boarding onOpen={setSheet} />
      <Families />
      <TheApp />
      <Visit onWrite={() => setWriting(true)} />
      {sheet && <ServiceSheet service={sheet} onClose={() => setSheet(null)} />}
      {writing && <ContactSheet onClose={() => setWriting(false)} />}
    </>
  )
}
