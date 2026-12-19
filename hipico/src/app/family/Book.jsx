import { Instructor, AssignedHorse } from '../../components/TeamProfile.jsx'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import {
  useStore, byId, occurrencesFor, bookClass, bookSingleClass, activePack, getPlan, planRemaining, planExpiry, hadTrial, slotsOn, isClosed, closedDateOn,
  planEnd, planRenewal, planStart, slotMinutes,
} from '../../data/store.js'
import { CLASS_PRICES } from '../../data/prices.js'
import { RiderPicker, useFamilyContext } from '../RiderPicker.jsx'
import { ConsentsGate } from '../Consents.jsx'
import { useBase } from '../Backend.jsx'
import { Icon } from '../../components/Icon.jsx'
import { Badge, Empty } from '../../components/ui.jsx'
import { useToast } from '../../components/Toast.jsx'
import { celebrate } from '../../components/celebrate.js'
import { todayKey, addDays, monthKeyOf, daysBetween } from '../../lib/time.js'
import { HourGrid, MonthGrid, ViewToggle, useCalView } from '../../components/Calendar.jsx'
import { LevelPill, RiderDot, riderColor } from '../../components/Colors.jsx'
import { Sheet } from '../../components/EditKit.jsx'

const DAYS = 7
const MAX_WEEKS = 2

export default function FamilyBook() {
  const { t, fmtDate, fmtTime, fmtMoney } = useI18n()
  const s = useStore()
  const toast = useToast()
  const { riderId } = useFamilyContext()
  const base = useBase()
  const rider = byId(s.riders, riderId)
  const today = todayKey()
  // "Ver detalle" from Inicio opens the day of that class (?fecha=YYYY-MM-DD).
  const [params] = useSearchParams()
  const asked = /^\d{4}-\d{2}-\d{2}$/.test(params.get('fecha') || '') && params.get('fecha') >= today ? params.get('fecha') : null
  const [week, setWeek] = useState(asked ? Math.floor(daysBetween(today, asked) / DAYS) : 0)
  const [date, setDate] = useState(asked || today)
  const [busy, setBusy] = useState(null)
  const [choice, setChoice] = useState(null) // { slotId, reason: 'noPlan' | 'planEmpty' }
  const [savedView, setView] = useCalView('family')
  const [fromLink, setFromLink] = useState(Boolean(asked))
  const view = fromLink ? 'day' : savedView // a class opened from Inicio shows its day
  const chooseView = (v) => { setFromLink(false); setView(v) }
  const [calMonth, setCalMonth] = useState(monthKeyOf(today))
  const [sheet, setSheet] = useState(null) // slot id opened from Semana
  const color = riderColor(s, riderId)

  const start = addDays(today, week * DAYS)
  const days = Array.from({ length: DAYS }, (_, i) => addDays(start, i))
  const occ = occurrencesFor(s, date, riderId)
  const month = monthKeyOf(date)
  const plan = getPlan(s, riderId, date)
  const monthName = fmtDate(`${month}-01`, { month: 'long' })

  const changeWeek = (w) => { setWeek(w); setDate(w === 0 ? today : addDays(today, w * DAYS)) }
  // From Mes: that day in Día (the strip moves to its week).
  const openDay = (d) => { setWeek(Math.floor(daysBetween(today, d) / DAYS)); setDate(d); setView('day') }
  const maxWeek = Math.max(MAX_WEEKS - 1, week)

  // No plan (and none renewing) or a used-up plan: plans come first, a single class is the quiet option.
  const standing = rider.planClasses && (!rider.planStart || rider.planStart <= date)
  const needsChoice = !plan ? (standing ? null : 'noPlan') : plan.used >= plan.total ? 'planEmpty' : null

  // A date after the current plan renews counts against the next period: say so before confirming.
  const current = getPlan(s, riderId, today)
  const inNext = Boolean(current && date > planEnd(current))
  const periodMonth = plan ? fmtDate(planStart(plan), { month: 'long' }) : fmtDate(current ? planRenewal(current) : date, { month: 'long' })
  const myDays = new Set(s.bookings.filter((b) => b.riderId === riderId && b.status === 'booked').map((b) => b.date))

  /** Why a class can't be confirmed, in plain words. The message stays until it's closed. */
  const explain = (code, o) => {
    if (code === 'level') return t('family.book.errLevel', { level: t(`levels.${o.slot.level}`).toLowerCase(), name: rider.name, riderLevel: t(`levels.${rider.level}`).toLowerCase() })
    if (code === 'closed') return t('family.book.errClosed', { day: fmtDate(date, { weekday: 'long' }) })
    if (code === 'full') return t('family.book.errFull')
    return t(`errors.${code}`, { month: monthName })
  }
  const fail = (code, o) => toast(explain(code, o), 'error', { sticky: true })

  const onBook = async (o, e) => {
    if (needsChoice) return setChoice({ slotId: o.slot.id, reason: needsChoice })
    const r = e?.currentTarget?.getBoundingClientRect()
    setBusy(o.slot.id)
    const res = await bookClass({ riderId, slotId: o.slot.id, date })
    setBusy(null)
    if (!res.ok && (res.code === 'noPlan' || res.code === 'planEmpty')) return setChoice({ slotId: o.slot.id, reason: res.code })
    if (res.ok) {
      if (r) celebrate(r.left + r.width / 2, r.top + r.height / 2)
      toast(t(inNext ? 'toasts.bookedNext' : 'toasts.booked', {
        name: rider.name, date: fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short' }), time: fmtTime(o.slot.time), n: res.remaining, month: periodMonth,
      }))
    } else {
      fail(res.code, o)
    }
  }

  const onSingle = async (o, kind, e) => {
    const r = e?.currentTarget?.getBoundingClientRect()
    setBusy(o.slot.id)
    const res = await bookSingleClass({ riderId, slotId: o.slot.id, date, kind })
    setBusy(null)
    if (!res.ok) return fail(res.code, o)
    setChoice(null)
    if (r) celebrate(r.left + r.width / 2, r.top + r.height / 2)
    if (kind === 'pack') toast(t('toasts.packBooked', { name: rider.name, n: res.left ?? 0 }))
    else toast(t('toasts.singleBooked', { kind: t(`classKind.${kind}`), name: rider.name, amount: fmtMoney(res.amount ?? CLASS_PRICES[kind]) }))
  }

  const slotItem = (o) => {
    const full = o.spotsLeft === 0
    let state = 'open'
    if (o.cancellation) state = 'cancelled'
    else if (o.mine) state = 'mine'
    else if (o.past) state = 'past'
    else if (full) state = 'full'
    else if (!o.levelOk) state = 'level'
    return (
      <li key={o.slot.id} className={`slot slot--${state} edge--${o.slot.level}`}>
        <div className="slot__time">
          <strong>{fmtTime(o.slot.time)}</strong>
          <span>{t('schedule.minutes', { n: slotMinutes(o.slot) })}</span>
        </div>
        <div className="slot__body">
          <p className="slot__title">{t(`disciplines.${o.slot.discipline}`)} <LevelPill level={o.slot.level} /></p>
          <p className="slot__meta"><Instructor person={o.instructor} /> · {t(`arenas.${o.slot.arena}`)}</p>
          {o.cancellation ? (
            <p className="slot__spots is-full">{o.cancellation.reason || t('schedule.cancelledShort')}</p>
          ) : (
            <p className={`slot__spots ${full ? 'is-full' : o.spotsLeft === 1 ? 'is-low' : ''}`}>
              {full ? t('family.book.full') : t('family.book.spotsLeft', { n: o.spotsLeft, cap: o.slot.capacity })}
            </p>
          )}
          {o.mine && <p className="slot__horse"><AssignedHorse horse={byId(s.horses, o.mine.horseId)} /></p>}
        </div>
        <div className="slot__action">
          {state === 'open' && <button type="button" className="btn btn--primary btn--sm" onClick={(e) => onBook(o, e)} disabled={busy !== null}>{busy === o.slot.id ? '…' : t(needsChoice ? 'family.book.options' : 'family.book.book')}</button>}
          {state === 'mine' && <Badge tone="success"><RiderDot color={color} size={8} /> {t('family.book.booked')}</Badge>}
          {state === 'past' && <button type="button" className="btn btn--sm" disabled>{t('family.book.past')}</button>}
          {state === 'cancelled' && <Badge tone="alert">{t('schedule.cancelledBadge')}</Badge>}
          {state === 'full' && <button type="button" className="btn btn--sm btn--muted" onClick={() => fail('full', o)}>{t('family.book.fullBtn')}</button>}
          {state === 'level' && <button type="button" className="btn btn--sm btn--muted" onClick={() => fail('level', o)}>{t('family.book.otherLevel')}</button>}
        </div>
        {state === 'open' && choice?.slotId === o.slot.id && (
          <div className="slot__choice">
            {(() => {
              const pack = activePack(s, rider.familyId, date)
              return pack && (
                <button type="button" className="btn btn--accent btn--block" disabled={busy !== null} onClick={(e) => onSingle(o, 'pack', e)}>
                  {t('family.book.withPack', { n: pack.classes - pack.used })}
                </button>
              )
            })()}
            {choice.reason === 'noPlan' ? (
              <>
                <p className="small">{t('family.book.choiceNoPlan', { name: rider.name })}</p>
                <Link to={`${base}/familia/plan?elegir=1`} className="btn btn--primary btn--block">{t('plan.choose')}</Link>
                <p className="slot__quiet">
                  {!hadTrial(s, riderId) && (
                    <button type="button" className="link link--quiet" disabled={busy !== null} onClick={(e) => onSingle(o, 'trial', e)}>
                      {t('family.book.tryTrial', { price: fmtMoney(CLASS_PRICES.trial) })}
                    </button>
                  )}
                  <button type="button" className="link link--quiet" disabled={busy !== null} onClick={(e) => onSingle(o, 'single', e)}>
                    {t('family.book.paySingle', { price: fmtMoney(CLASS_PRICES.single) })}
                  </button>
                </p>
              </>
            ) : (
              <>
                <p className="small">{t('family.book.choiceEmpty', { name: rider.name })}</p>
                <Link to={`${base}/familia/plan?cambiar=1`} className="btn btn--primary btn--block">{t('family.book.biggerPlan')}</Link>
                <p className="slot__quiet">
                  <button type="button" className="link link--quiet" disabled={busy !== null} onClick={(e) => onSingle(o, 'extra', e)}>
                    {t('family.book.bookExtra', { price: fmtMoney(CLASS_PRICES.extra) })}
                  </button>
                </p>
              </>
            )}
          </div>
        )}
      </li>
    )
  }

  // Semana: the week of the strip as columns; each class shows its time, name, level and free places.
  const weekBlocks = (d) => occurrencesFor(s, d, riderId).map((o) => ({
    key: o.slot.id, time: o.slot.time,
    node: (
      <button type="button" className={`wgrid__class level--${o.slot.level} ${o.mine ? 'is-mine' : ''} ${o.cancellation ? 'is-cancelled' : ''} ${o.past ? 'is-past' : ''}`}
        style={o.mine ? { '--rc': color } : undefined} onClick={() => { setDate(d); setChoice(null); setSheet(o.slot.id) }}>
        <strong>{fmtTime(o.slot.time)}</strong> {t(`disciplines.${o.slot.discipline}`)}
        <span>{o.cancellation ? t('schedule.cancelledShort') : o.mine ? <><RiderDot color={color} size={8} /> {t('family.book.booked')}</> : o.spotsLeft === 0 ? t('family.book.full') : t('calendar.free', { n: o.spotsLeft })}</span>
      </button>
    ),
  }))
  const monthInfo = (d) => {
    const closed = isClosed(s, d)
    return {
      closed, note: closedDateOn(s, d)?.note || '', disabled: d < today,
      dots: closed ? [] : occurrencesFor(s, d, riderId).map((o) => ({ key: o.slot.id, level: o.slot.level, mine: Boolean(o.mine), color })),
    }
  }
  const sheetOcc = sheet ? occ.find((o) => o.slot.id === sheet) : null

  return (
    <div className="page">
      <h1 className="page__title">{t('family.book.title')}</h1>
      <RiderPicker />
      <ConsentsGate riderId={riderId}>

      <div className="planline">
        {plan ? (
          <>
            <Icon name="plan" size={18} />
            <span>{t('family.book.planLine', { name: rider.name, n: planRemaining(plan), date: fmtDate(planExpiry(plan), { day: 'numeric', month: 'short' }) })}</span>
            <LevelPill level={rider.level} />
          </>
        ) : inNext && standing ? (
          // After the renewal the class comes out of the next period: only that line, never "Sin plan".
          <>
            <Icon name="calendar" size={18} />
            <span>{t('family.book.nextPeriod', { month: periodMonth, date: fmtDate(planRenewal(current), { day: 'numeric', month: 'short' }) })}</span>
          </>
        ) : (
          <>
            <Icon name="alert" size={18} />
            <span>{t('family.book.noPlanLine', { month: monthName })}</span>
            <Link to={`${base}/familia/plan`} className="link">{t('plan.choose')}</Link>
          </>
        )}
      </div>

      <ViewToggle value={view} onChange={chooseView} />

      {view === 'month' && <MonthGrid month={calMonth} onMonth={setCalMonth} info={monthInfo} onPick={openDay} selected={date} />}
      {view === 'week' && (
        <>
          <div className="row between weekbar">
            <button type="button" className="iconbtn iconbtn--card" disabled={week === 0} onClick={() => changeWeek(week - 1)} aria-label={t('common.prev')}><Icon name="chevronLeft" size={20} /></button>
            <p className="card__title center grow">{fmtDate(start, { day: 'numeric', month: 'short' })} – {fmtDate(addDays(start, DAYS - 1), { day: 'numeric', month: 'short' })}</p>
            <button type="button" className="iconbtn iconbtn--card" disabled={week >= maxWeek} onClick={() => changeWeek(week + 1)} aria-label={t('common.next')}><Icon name="chevronRight" size={20} /></button>
          </div>
          <HourGrid days={days.map((d) => ({ date: d, closed: isClosed(s, d), note: closedDateOn(s, d)?.note }))} blocks={weekBlocks} />
        </>
      )}
      {sheetOcc && (
        <Sheet title={fmtDate(date, { weekday: 'long', day: 'numeric', month: 'short' })} onClose={() => setSheet(null)}>
          {inNext && <p className="notice notice--info nextperiod" role="note"><Icon name="calendar" size={18} /><span>{t('family.book.nextPeriod', { month: periodMonth, date: fmtDate(planRenewal(current), { day: 'numeric', month: 'short' }) })}</span></p>}
          <ul className="slots">{slotItem(sheetOcc)}</ul>
        </Sheet>
      )}

      {view === 'day' && <>
      <div className="daystrip">
        <button type="button" className="iconbtn" disabled={week === 0} onClick={() => changeWeek(week - 1)} aria-label={t('common.prev')}>
          <Icon name="chevronLeft" size={20} />
        </button>
        <div className="daystrip__days">
          {days.map((d) => {
            const closed = isClosed(s, d)
            const count = closed ? 0 : slotsOn(s, d).length
            return (
              <button key={d} type="button" disabled={d < today} aria-label={myDays.has(d) ? `${fmtDate(d)} · ${t('family.book.hasClass')}` : undefined}
                className={`day ${d === date ? 'is-active' : ''} ${count ? '' : 'day--off'} ${closed ? 'day--closed' : ''} ${myDays.has(d) ? 'day--mine' : ''}`} onClick={() => setDate(d)}>
                <span className="day__wd">{fmtDate(d, { weekday: 'short' }).replace('.', '')}</span>
                <span className="day__num">{fmtDate(d, { day: 'numeric' })}</span>
                <span className="day__dot" aria-hidden="true" />
              </button>
            )
          })}
        </div>
        <button type="button" className="iconbtn" disabled={week >= maxWeek} onClick={() => changeWeek(week + 1)} aria-label={t('common.next')}>
          <Icon name="chevronRight" size={20} />
        </button>
      </div>

      <p className="daylabel">{fmtDate(date)}{date === today ? ` · ${t('common.today')}` : ''}</p>
      {inNext && plan && occ.length > 0 && (
        <p className="notice notice--info nextperiod" role="note">
          <Icon name="calendar" size={18} />
          <span>{t('family.book.nextPeriod', { month: periodMonth, date: fmtDate(planRenewal(current), { day: 'numeric', month: 'short' }) })}
            {plan && <><br /><strong>{t('family.book.nextPeriodCount', { month: periodMonth.charAt(0).toUpperCase() + periodMonth.slice(1), used: plan.used, total: plan.total })}</strong></>}</span>
        </p>
      )}

      {occ.length === 0 ? (
        <Empty icon="sun" title={t(isClosed(s, date) ? 'family.book.closedTitle' : 'family.book.noSlotsTitle')}>
          {closedDateOn(s, date)?.note && <p className="small muted">{closedDateOn(s, date).note}</p>}
          <button type="button" className="btn btn--outline" onClick={() => setDate(addDays(date, 1))}>{t('family.book.nextDay')} <Icon name="chevronRight" size={18} /></button>
        </Empty>
      ) : (
        <ul className="slots">
          {occ.map(slotItem)}
        </ul>
      )}
      </>}
      {plan && <p className="muted small center mt16">{t('plan.expires', { date: fmtDate(planExpiry(plan), { day: 'numeric', month: 'long' }) })} · {t('family.book.cancelRule')}</p>}
      </ConsentsGate>
    </div>
  )
}
