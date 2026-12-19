import { Instructor, AssignedHorse } from '../../components/TeamProfile.jsx'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import {
  useStore, byId, upcomingBookings, canCancel,
  boardingStatus, CANCEL_WINDOW_HOURS, clubCancelledBookings, familyDueSoon, movedBookings,
} from '../../data/store.js'
import { RiderPicker, useFamilyContext } from '../RiderPicker.jsx'
import { PackCard } from './PackCard.jsx'
import { packSummary } from '../../data/store.js'
import { useBase } from '../Backend.jsx'
import { Icon } from '../../components/Icon.jsx'
import { Badge, Empty, SectionTitle, waLink } from '../../components/ui.jsx'
import { useToast } from '../../components/Toast.jsx'
import { TZ } from '../../lib/time.js'
import { BOARDING_MONTHLY } from '../../data/prices.js'
import { ReceiptBadge } from '../../components/Transfer.jsx'
import { concept } from '../../components/PaymentHistory.jsx'
import { ActivePlanCard } from './ActivePlan.jsx'
import { UpcomingList, CancelClassButton } from './Upcoming.jsx'
import { GreetingMark } from '../../components/GreetingMark.jsx'
import { getPlan, planRenewal, moduleOn } from '../../data/store.js'
import { useDesktop } from '../../components/Desk.jsx'
import { StatusPill, LevelPill, RiderDot, riderColor, HorseAvatar } from '../../components/Colors.jsx'
import { PayDialog } from '../../components/PayDialog.jsx'
import { ConsentsBanner } from '../Consents.jsx'

function greetingKey() {
  const h = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: TZ }).format(new Date()))
  return h < 12 ? 'morning' : h < 19 ? 'afternoon' : 'evening'
}

export default function FamilyHome() {
  const { t, fmtDate, fmtTime, fmtMoney } = useI18n()
  const s = useStore()
  const toast = useToast()
  const { riderId, riders } = useFamilyContext()
  const base = useBase()
  const rider = byId(s.riders, riderId)
  const family = byId(s.families, s.session.familyId)
  const upcoming = upcomingBookings(s, [riderId])
  const cancelled = clubCancelledBookings(s, riders.map((r) => r.id))
  const moved = movedBookings(s, riders.map((r) => r.id))
  const next = upcoming[0]
  const boarding = boardingStatus(s, family.id)
  // Transfer receipts: waiting, rejected, or approved in the last two weeks.
  const receipts = s.payments.filter((p) => p.familyId === family.id && p.receiptStatus &&
    (p.status === 'pending' || (p.reviewedAt && Date.now() - new Date(p.reviewedAt).getTime() < 14 * 864e5)))

  const dueSoon = familyDueSoon(s, family.id)
  const desk = useDesktop()
  // Every "Pagar" opens the same payment lightbox (Transferencia · Tarjeta · En el club).
  const [paying, setPaying] = useState(null)
  const payBoarding = async (b) => {
    if (b.payment) return setPaying(b.payment.id)
    const res = await requestBoardingPayment(family.id)
    if (!res.ok && res.code !== 'pendingExists') return toast(t(`errors.${res.code}`), 'error')
    const id = getState().payments.find((p) => p.familyId === family.id && p.service === 'boarding' && p.status === 'pending' && p.meta?.horseId === b.horse.id)?.id
    if (id) setPaying(id)
  }



  const planBlock = (
    <>
      <ActivePlanCard riderId={riderId} />

    </>
  )
  // Pagos por vencer: always a card (an empty one says so and opens Pagos).
  const dueBlock = dueSoon.length > 0 ? (
    <section className="card duecard c-terracotta edge-c" aria-label={t('familyDue.title')}>
      <p className="card__label">{t('familyDue.title')}</p>
      <ul className="list">
        {dueSoon.map((p) => (
          <li key={p.id} className="list__row">
            <div className="grow">
              <p className="list__title">{concept(t, p)}{p.meta?.riderId ? ` · ${byId(s.riders, p.meta.riderId)?.name}` : ''}{p.meta?.horseId ? ` · ${byId(s.horses, p.meta.horseId)?.name}` : ''}</p>
              <p className="small"><StatusPill status={p.state === 'overdue' ? 'overdue' : p.state === 'today' ? 'pending' : 'neutral'}>{t(`familyDue.${p.state}`, { date: fmtDate(p.due, { day: 'numeric', month: 'short' }) })}</StatusPill></p>
            </div>
            <strong>{fmtMoney(p.amount)}</strong>
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setPaying(p.id)}>{t('familyDue.pay')}</button>
          </li>
        ))}
      </ul>
    </section>
  ) : (
    <section className="card duecard" aria-label={t('familyDue.title')}>
      <p className="card__label">{t('familyDue.title')}</p>
      <Empty icon="receipt" title={t('familyDue.none')}>
        <Link to={`${base}/familia/pagos`} className="link">{t('familyDue.seePayments')}</Link>
      </Empty>
    </section>
  )
  const cancelledBlock = (
    <>
      {cancelled.map((b) => {
        const reason = (s.cancellations || []).find((c) => c.slotId === b.slotId && c.date === b.date)?.reason
        return (
          <div key={b.id} className="notice notice--alert" role="status">
            <Icon name="alert" size={18} />
            <span>
              <strong>{t('schedule.cancelledTitle')}</strong> · {byId(s.riders, b.riderId)?.name} · {fmtDate(b.date, { weekday: 'short', day: 'numeric', month: 'short' })} {fmtTime(b.slot.time)}
              <br /><span className="small">{reason ? `${reason} · ` : ''}{t('schedule.backToPlan')}</span>
            </span>
          </div>
        )
      })}
      {moved.map((b) => (
        <div key={`m${b.id}`} className="notice notice--info" role="status">
          <Icon name="clock" size={18} />
          <span>
            <strong>{t('schedule.movedTitle')}</strong> · {byId(s.riders, b.riderId)?.name} · {fmtDate(b.date, { weekday: 'short', day: 'numeric', month: 'short' })}
            <br /><span className="small">{t('schedule.movedText', { time: fmtTime(b.slot.time), before: fmtTime(b.movedFrom) })}</span>
          </span>
        </div>
      ))}
    </>
  )
  const nextBlock = (
    <>
      {next ? (
        <NextClassCard booking={next} s={s} rider={rider} />
      ) : (
        <section className="card nextclass c-slate edge-c" aria-label={t('family.home.nextClass')}>
          <p className="card__label card__eyebrow"><Icon name="calendar" size={15} /> {t('family.home.nextClass')}</p>
          <Empty icon="horseHead" title={t('family.home.noClassTitle', { name: rider.name })}>
            <Link to={`${base}/familia/reservar`} className="btn btn--primary"><Icon name="calendar" size={18} /> {t('family.home.bookNow')}</Link>
          </Empty>
        </section>
      )}
    </>
  )
  const upcomingBlock = (
    <>
      {upcoming.length > 1 && (
        <>
          <SectionTitle icon="calendar">{t('family.home.upcoming')}</SectionTitle>
          <UpcomingList bookings={upcoming.slice(1)} />
        </>
      )}

    </>
  )
  const receiptsBlock = (
    <>
      {receipts.length > 0 && (
        <>
          <SectionTitle icon="receipt">{t('receipt.homeTitle')}</SectionTitle>
          <ul className="list card">
            {receipts.map((p) => (
              <li key={p.id} className="list__row list__row--stack">
                <div className="row gap">
                  <span className="grow">
                    <span className="list__title">{concept(t, p)}{p.meta?.riderId ? ` · ${byId(s.riders, p.meta.riderId)?.name}` : ''}</span>
                    <span className="small muted"> · {fmtMoney(p.amount)}</span>
                  </span>
                  <ReceiptBadge status={p.receiptStatus} />
                </div>
                {p.receiptStatus === 'rejected' && (
                  <p className="small transfer__note"><Icon name="alert" size={14} /> {p.receiptNote} · <Link to={`${base}/familia/plan`} className="link">{t('receipt.uploadAgain')}</Link></p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

    </>
  )
  // The pensión as a card, its title inside like every card on Inicio: "PENSIÓN · RELÁMPAGO" with the status on the
  // same line, then the horse's photo, "Pensión de octubre · $9,500" and "Pagar pensión".
  const boardingBlock = (
    <>
      {boarding.length ? boarding.map((b) => (
        <section className="card boardcard c-sage edge-c" key={b.horse.id} aria-label={t('family.home.boarding')}>
          <div className="row between gap">
            <p className="card__label card__eyebrow"><Icon name="horseHead" size={15} /> {t('family.home.boarding')} · {b.horse.name}</p>
            <StatusPill status={b.status === 'paid' ? 'paid' : 'pending'}>{t(`boarding.status.${b.status}`)}</StatusPill>
          </div>
          <div className="boardcard__row">
            <HorseAvatar horse={b.horse} size={56} />
            <div className="grow">
              <p className="card__title">{t('boarding.monthOf', { month: fmtDate(`${b.month}-01`, { month: 'long' }) })}</p>
              {(b.payment?.amount ?? BOARDING_MONTHLY) > 0 && <p className="small muted">{fmtMoney(b.payment?.amount ?? BOARDING_MONTHLY)}</p>}
            </div>
          </div>
          {b.status !== 'paid' && (
            <div className="boardcard__actions">
              <button type="button" className="btn btn--primary btn--block" onClick={() => payBoarding(b)}><Icon name="receipt" size={18} /> {t('boarding.payInside')}</button>
            </div>
          )}
        </section>
      )) : (
        <section className="card boardcard" aria-label={t('family.home.boarding')}>
          <p className="card__label card__eyebrow"><Icon name="horseHead" size={15} /> {t('family.home.boarding')}</p>
          <Empty icon="saddle" title={t('boarding.noneTitle')}>
            <a className="btn btn--outline" href={waLink(t('boarding.waText'))} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={18} /> {t('boarding.ask')}</a>
          </Empty>
        </section>
      )}
    </>
  )

  // A slim band: only the greeting and the rider chips on one row. The plan card sits under it, light, on its own.
  const head = (
    <section className="homehead homehead--slim">
      <div className="hello">
        <p className="hello__eyebrow">{t(`family.greeting.${greetingKey()}`)}</p>
        <h1>{family.contact.split(' ')[0]} <GreetingMark time={greetingKey()} /></h1>
      </div>
      <RiderPicker />
    </section>
  )

  const tiles = <QuickTiles s={s} rider={rider} familyId={family.id} dueCount={dueSoon.length} />
  // Desktop: the band, then the plan (7/12) and the next class (5/12) side by side, then payments due and the rest in a
  // 2-column grid filled from the left (an odd last card spans the width: no lone block in a corner), the quick tiles last.
  // Phone: the band, the plan card, the quick tiles, then the rest.
  return (
    <div className="page">
      <ConsentsBanner />
      {desk ? (
        <>
          {head}
          {cancelledBlock}
          <div className="homerow">{planBlock}{nextBlock}</div>
          <div className="homegrid">
            {[packSummary(s, family.id) && <PackCard key="pack" s={s} familyId={family.id} />, dueBlock, upcoming.length > 1 && upcomingBlock, receipts.length > 0 && receiptsBlock, boardingBlock].filter(Boolean).map((block, i) => <div key={i}>{block}</div>)}
          </div>
          {tiles}
        </>
      ) : (
        <>{head}{planBlock}<PackCard s={s} familyId={family.id} />{tiles}{cancelledBlock}{nextBlock}{dueSoon.length > 0 && dueBlock}{upcomingBlock}{receiptsBlock}{boardingBlock}</>
      )}
      {paying && <PayDialog paymentId={paying} onClose={() => setPaying(null)} />}
    </div>
  )

}

function NextClassCard({ booking, s, rider }) {
  const { t, fmtDate, fmtTime } = useI18n()
  const base = useBase()
  const slot = booking.slot
  const instructor = byId(s.instructors, slot.instructorId)
  const horse = byId(s.horses, booking.horseId)
  const cancellable = canCancel(booking, slot)
  return (
    <section className="card nextclass c-slate edge-c" aria-label={t('family.home.nextClass')}>
      <div className="row between gap-sm">
        <p className="card__label">{t('family.home.nextClass')} · <RiderDot color={riderColor(s, rider.id)} size={8} /> {rider.name}</p>
        <LevelPill level={slot.level} />
      </div>
      <p className="nextclass__when">{fmtDate(booking.date, { weekday: 'short', day: 'numeric', month: 'short' })} · {fmtTime(slot.time)}</p>
      <p className="small muted">{t(`disciplines.${slot.discipline}`)} · <Instructor person={instructor} /> · {t(`arenas.${slot.arena}`)}</p>
      {horse && <AssignedHorse horse={horse} />}
      <div className="row gap-sm wrap nextclass__actions">
        <Link to={`${base}/familia/reservar?fecha=${booking.date}`} className="btn btn--slate btn--sm">{t('family.home.seeDetail')}</Link>
        {cancellable
          ? <CancelClassButton booking={booking} className="btn btn--outline btn--sm" label={t('family.home.cancel')} />
          : <p className="small muted nextclass__note"><Icon name="info" size={14} /> {t('family.home.cancelClosed', { hours: CANCEL_WINDOW_HOURS })}</p>}
      </div>
    </section>
  )
}

/** Quick tiles: each section with its color; hover or tap fills the tile with its color glass. */
function QuickTiles({ s, rider, familyId, dueCount }) {
  const { t, fmtDate } = useI18n()
  const base = useBase()
  const plan = getPlan(s, rider.id)
  const hasHorse = s.horses.some((h) => h.ownerFamilyId === familyId && h.status !== 'sold')
  const short = (d) => fmtDate(d, { day: 'numeric', month: 'short' })
  const items = [
    { to: 'reservar', color: 'mustard', icon: 'calendar', title: t('tabs.book'), text: t('homeTiles.classes') },
    { to: 'plan', color: 'sage', icon: 'horseshoe', title: t('tabs.plan'), text: plan ? t('homeTiles.plan', { n: plan.total, date: short(planRenewal(plan)) }) : t('homeTiles.noPlan') },
    hasHorse && { to: 'caballo', color: 'terracotta', icon: 'horseHead', title: t('myHorse.title'), text: t('homeTiles.horse') },
    { to: 'pagos', color: 'slate', icon: 'receipt', title: t('homeTiles.payments'), text: dueCount ? t('homeTiles.paymentsDue', { n: dueCount }) : t('homeTiles.paymentsOk') },
    { to: 'eventos', color: 'plum', icon: 'balloons', title: t('homeTiles.events'), text: t('homeTiles.eventsText') },
    moduleOn(s, 'moduleShop') && { to: 'tienda', color: 'plum', icon: 'hanger', title: t('shop.nav'), text: t('homeTiles.shopText') },
    { to: 'perfil', color: 'sage', icon: 'user', title: t('homeTiles.profile'), text: t('homeTiles.profileText') },
  ].filter(Boolean)
  return (
    <nav className="ctiles hometiles" aria-label={t('homeTiles.label')}>
      {items.map((x) => (
        <Link key={x.to} to={`${base}/familia/${x.to}`} className={`ctile c-${x.color}`}>
          <span className="ctile__icon"><Icon name={x.icon} size={22} /></span>
          <span className="ctile__title">{x.title}</span>
          <span className="ctile__text">{x.text}</span>
        </Link>
      ))}
    </nav>
  )
}
