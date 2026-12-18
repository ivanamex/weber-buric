import { HorsePicker } from '../../components/Picker.jsx'
import { assignClassHorse, horseBusy, horsePhotoUrl } from '../../data/store.js'
import { Instructor, AssignedHorse } from '../../components/TeamProfile.jsx'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useBase } from '../Backend.jsx'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useStore, byId, occurrencesFor, getPlan, planRemaining, markAttendance, markClassAttended } from '../../data/store.js'
import { Icon } from '../../components/Icon.jsx'
import { Badge, Empty } from '../../components/ui.jsx'
import { useToast } from '../../components/Toast.jsx'
import { todayKey, addDays } from '../../lib/time.js'
import { useDeskAction } from '../../components/Desk.jsx'
import { LevelPill, RiderDot, riderColor, StatusPill } from '../../components/Colors.jsx'

export default function AdminToday() {
  const { t, fmtDate, fmtTime } = useI18n()
  const s = useStore()
  const toast = useToast()
  const [changing, change] = useState(null)
  const today = todayKey()
  const [date, setDate] = useState(today)
  const base = useBase()
  useDeskAction({ label: t('desk.print'), icon: 'printer', onClick: () => window.print() }, [])

  const occ = occurrencesFor(s, date, null, { includeClosed: true }).filter((o) => o.bookings.length > 0)
  const hours = [...new Set(occ.map((o) => o.slot.time))]
  const all = occ.flatMap((o) => o.bookings)
  const count = (st) => all.filter((b) => b.status === st).length

  const onMark = async (b, status) => {
    const res = await markAttendance(b.id, status)
    const name = byId(s.riders, b.riderId).name
    if (!res.ok) return toast(t('errors.notFound'), 'error')
    toast(res.status === 'booked' ? t('toasts.attendanceCleared', { name }) : t(`toasts.${res.status}`, { name }), res.status === 'noshow' ? 'info' : 'success')
  }

  const onAll = async (o) => {
    const res = await markClassAttended(o.slot.id, date)
    toast(res.ok ? t('toasts.allCame', { n: res.marked ?? o.bookings.length }) : t(`errors.${res.code}`), res.ok ? 'success' : 'error')
  }

  return (
    <div className="page">
      <div className="row between">
        <h1 className="page__title">{date === today ? t('admin.today.title') : fmtDate(date, { weekday: 'long' })}</h1>
        <div className="row gap-sm">
          <button type="button" className="iconbtn iconbtn--card" onClick={() => setDate(addDays(date, -1))} aria-label={t('common.prev')}><Icon name="chevronLeft" size={20} /></button>
          {date !== today && <button type="button" className="btn btn--sm btn--outline" onClick={() => setDate(today)}>{t('common.today')}</button>}
          <button type="button" className="iconbtn iconbtn--card" onClick={() => setDate(addDays(date, 1))} aria-label={t('common.next')}><Icon name="chevronRight" size={20} /></button>
        </div>
      </div>
      <p className="daylabel">{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>

      <div className="stats">
        <div className="stat"><strong>{occ.length}</strong><span>{t('admin.today.classes')}</span></div>
        <div className="stat"><strong>{all.length}</strong><span>{t('admin.today.riders')}</span></div>
        <div className="stat stat--sage"><strong>{count('attended')}</strong><span>{t('admin.today.came')}</span></div>
        <div className="stat stat--danger"><strong>{count('noshow')}</strong><span>{t('admin.today.noshow')}</span></div>
      </div>

      {hours.length === 0 ? (
        <Empty icon="helmet" title={t('admin.today.emptyTitle')}>
          <Link to={`${base}/direccion/horario`} className="btn btn--outline"><Icon name="calendar" size={18} /> {t('admin.today.seeSchedule')}</Link>
        </Empty>
      ) : <div className="hours">{hours.map((h) => (
        <section key={h} className="hourgroup">
          <h2 className="hourgroup__time">{fmtTime(h)}</h2>
          {occ.filter((o) => o.slot.time === h).map((o) => (
            <div key={o.slot.id} className={`card classcard edge--${o.slot.level}`}>
              <div className="classcard__head">
                <div>
                  <p className="card__title">{t(`disciplines.${o.slot.discipline}`)} <LevelPill level={o.slot.level} /></p>
                  <p className="small muted"><Instructor person={o.instructor} /> · {t(`arenas.${o.slot.arena}`)}</p>
                </div>
                <div className="classcard__side">
                  <span className={`seats ${o.spotsLeft === 0 ? 'seats--full' : ''}`} title={o.spotsLeft > 0 ? t('admin.today.seatsFree', { n: o.spotsLeft }) : undefined}>
                    <Icon name="user" size={15} />
                    <span>{o.spotsLeft === 0 ? t('admin.today.seatsFull', { n: o.bookings.length, cap: o.slot.capacity }) : t('admin.today.seats', { n: o.bookings.length, cap: o.slot.capacity })}
                      {o.spotsLeft > 0 && <small>{t('admin.today.seatsFree', { n: o.spotsLeft })}</small>}</span>
                  </span>
                  {o.bookings.some((b) => b.status !== 'attended') && (
                    <button type="button" className="pill pill--sage" onClick={() => onAll(o)}><Icon name="check" size={15} /> {t('admin.today.allCame')}</button>
                  )}
                </div>
              </div>
              <ul className="attendees">
                {o.bookings.map((b) => {
                  const rider = byId(s.riders, b.riderId)
                  const family = byId(s.families, rider.familyId)
                  const horse = byId(s.horses, b.horseId)
                  const plan = getPlan(s, rider.id, date)
                  return (
                    <li key={b.id} className={`attendee attendee--${b.status}`}>
                      <div className="attendee__info">
                        <p className="list__title"><RiderDot color={riderColor(s, rider.id)} /> {rider.name} <span className="muted small">· {family.name.replace(/^Familia |^Family /, '')}</span></p>
                        <p className="small"><AssignedHorse horse={horse} own={horse?.type === 'boarded'} /></p>
                        {b.status === 'booked' && (changing === b.id
                          ? <HorsePicker items={s.horses} people={s.instructors} resolve={horsePhotoUrl}
                              filter={(h) => h.active !== false && h.tags?.includes('escuela') && !horseBusy(s, h.id, date, o.slot.time, o.slot.duration || 60)}
                              onPick={async (h) => {
                                const result = await assignClassHorse(b.id, h.id)
                                if (result.ok) change(null)
                                else toast(t('errors.' + result.code), 'error')
                              }} />
                          : <button className="link" onClick={() => change(b.id)}>{t('profiles.changeHorse')}</button>)}
                        {horse?.groomId && <p className="small muted">{t(horse.sex === 'mare' ? 'stable.groomedMare' : 'stable.groomed', { name: byId(s.instructors, horse.groomId)?.name })}</p>}
                        <p className="small row gap-sm wrap">
                          <Badge tone={(b.kind || 'plan') === 'plan' ? 'neutral' : 'accent'}>{t(`classKind.tag.${b.kind || 'plan'}`)}</Badge>
                          {(b.kind || 'plan') !== 'plan'
                            ? <StatusPill status={byId(s.payments, b.paymentId)?.status === 'paid' ? 'paid' : 'pending'}>{t(byId(s.payments, b.paymentId)?.status === 'paid' ? 'plan.paid' : 'plan.pendingPay')}</StatusPill>
                            : plan
                            ? <>
                                <StatusPill status={plan.paid ? 'paid' : 'pending'}>{plan.paid ? t('admin.today.planOk', { n: planRemaining(plan) }) : t('plan.pendingPay')}</StatusPill>
                                {plan.paid && planRemaining(plan) === 0 && <span className="renewhint">{t('admin.today.renew')}</span>}
                              </>
                            : <StatusPill status="overdue">{t('plan.none')}</StatusPill>}
                        </p>
                      </div>
                      <div className="attendee__actions">
                        <button type="button" className={`pill pill--sage ${b.status === 'attended' ? 'is-on' : ''}`} onClick={() => onMark(b, 'attended')} aria-pressed={b.status === 'attended'}>
                          <Icon name="check" size={15} /> {t('admin.today.came')}
                        </button>
                        <button type="button" className={`pill pill--danger ${b.status === 'noshow' ? 'is-on' : ''}`} onClick={() => onMark(b, 'noshow')} aria-pressed={b.status === 'noshow'}>
                          <Icon name="x" size={15} /> {t('admin.today.noshow')}
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </section>
      ))}</div>}
      <p className="muted small center mt16">{t('admin.today.rule')}</p>
    </div>
  )
}
