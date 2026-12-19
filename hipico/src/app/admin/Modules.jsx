import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { DateInput } from '../../components/DateInput.jsx'
import { setConsentsRequired, useStore, saveModules, savePromoteDemo, closedWeekdays, saveClosedWeekdays, addClosedDates, deleteClosedDate, saveReminderSettings, closingImpact } from '../../data/store.js'
import { weekdayOf } from '../../lib/time.js'
import { Icon } from '../../components/Icon.jsx'
import { SectionTitle } from '../../components/ui.jsx'
import { SaveBar, useFormState } from '../../components/EditKit.jsx'
import { useToast } from '../../components/Toast.jsx'
import { todayKey } from '../../lib/time.js'
import { useSave } from './useSave.js'
import { VersionLine } from '../../components/UpdateBar.jsx'
import { TAG_IDS } from '../../site/measure/consent.js'

const WEEK = [1, 2, 3, 4, 5, 6, 0]

/** Payment reminders: on/off, the pensión's day of the month, a note added to every reminder, and how the last run went. */
function ReminderSettings() {
  const { t, fmtInstant } = useI18n()
  const s = useStore()
  const [run, busy, error] = useSave()
  const st = s.settings || {}
  const [f, setF, dirty] = useFormState(() => ({ remindersOn: st.remindersOn !== false, boardingDueDay: st.boardingDueDay || 1, reminderNote: st.reminderNote || '' }))
  const status = s.mode === 'demo' ? t('reminders.demo')
    : !st.remindersLastRun ? t('reminders.neverRan')
      : t(st.remindersEmail ? 'reminders.emailOk' : 'reminders.emailOff', { date: fmtInstant(st.remindersLastRun, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) })
  return (
    <form className="inline-form" onSubmit={(e) => { e.preventDefault(); run(() => saveReminderSettings(f), t('reminders.saved'), null, { inline: true }) }}>
      <p className="small muted">{t('reminders.intro')}</p>
      <label className="list__row reminders__switch">
        <span className="grow list__title">{t('reminders.on')}</span>
        <span className="switch">
          <input type="checkbox" role="switch" checked={f.remindersOn} onChange={(e) => setF({ ...f, remindersOn: e.target.checked })} aria-label={t('reminders.on')} />
          <span aria-hidden="true" />
        </span>
      </label>
      <label className="field" htmlFor="rm-day"><span>{t('reminders.dueDay')}</span>
        <input id="rm-day" className="input" type="number" inputMode="numeric" min={1} max={28} required value={f.boardingDueDay} onChange={(e) => setF({ ...f, boardingDueDay: e.target.value })} />
        <small className="muted">{t('reminders.dueDayHint')}</small>
      </label>
      <label className="field" htmlFor="rm-note"><span>{t('reminders.note')}</span>
        <textarea id="rm-note" className="input" rows={2} maxLength={300} placeholder={t('reminders.notePh')} value={f.reminderNote} onChange={(e) => setF({ ...f, reminderNote: e.target.value })} />
      </label>
      <p className={`small reminders__status ${s.mode !== 'demo' && st.remindersLastRun && !st.remindersEmail ? 'is-off' : ''}`}><Icon name="info" size={15} /> {status}</p>
      {dirty && <SaveBar busy={busy} dirty={dirty} error={error} />}
    </form>
  )
}

/** Asks before closing days that have classes booked: "Se cancelarán N clases de M familias". */
function CloseConfirm({ impact, busy, onConfirm, onBack, label }) {
  const { t } = useI18n()
  return (
    <div className="danger-zone" role="alertdialog" aria-label={t('closed.confirmTitle')}>
      <p className="small"><strong>{impact.classes ? t('closed.confirmText', { n: impact.classes, m: impact.families }) : t('closed.confirmNone')}</strong>
        {impact.classes > 0 && <><br />{t('closed.confirmHint')}</>}</p>
      <div className="row gap-sm end">
        <button type="button" className="btn btn--sm" onClick={onBack}>{t('common.cancel')}</button>
        <button type="button" className="btn btn--sm btn--dangerSolid" disabled={busy} onClick={onConfirm}>{label}</button>
      </div>
    </div>
  )
}

function ClosedWeekdays() {
  const { t } = useI18n()
  const s = useStore()
  const toast = useToast()
  const [run, busy, error] = useSave()
  const [days, setDays, dirty] = useFormState(() => [...closedWeekdays(s)].sort())
  const [asking, setAsking] = useState(null)
  const toggle = (d) => { setAsking(null); setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort()) }
  // Closing a weekday cancels the classes already booked on it (they return to the plans), as closed dates do.
  const save = () => run(() => saveClosedWeekdays(days), null, (res) => {
    setAsking(null)
    toast(res.bookings ? t('closed.savedCancelled', { n: res.bookings }) : t('closed.saved'))
  }, { inline: true })
  const onSubmit = (e) => {
    e.preventDefault()
    const impact = closingImpact(s, (d) => days.includes(weekdayOf(d)))
    if (impact.classes) setAsking(impact)
    else save()
  }
  return (
    <form className="inline-form" onSubmit={onSubmit}>
      <div className="field"><span>{t('closed.weekdays')}</span>
        <div className="daychips daychips--closed" role="group" aria-label={t('closed.weekdays')}>
          {WEEK.map((d) => (
            <button key={d} type="button" className={`daychip ${days.includes(d) ? 'is-active' : ''}`} aria-pressed={days.includes(d)}
              aria-label={t(`schedule.weekdays.${d}`)} title={t(`schedule.weekdays.${d}`)} onClick={() => toggle(d)}>{t(`schedule.dayShort.${d}`)}</button>
          ))}
        </div>
      </div>
      {asking ? <CloseConfirm impact={asking} busy={busy} onConfirm={save} onBack={() => setAsking(null)} label={t('closed.confirmSave')} />
        : dirty && <SaveBar busy={busy} dirty={dirty} error={error} />}
    </form>
  )
}

function ClosedDates() {
  const { t, fmtDate } = useI18n()
  const s = useStore()
  const toast = useToast()
  const [run, busy, error] = useSave()
  const today = todayKey()
  // Empty until management picks the dates; closing always asks first.
  const [f, setF, dirty] = useFormState({ from: '', to: '', note: '' })
  const [key, setKey] = useState(0)
  const [asking, setAsking] = useState(null)
  const list = (s.closedDates || []).filter((c) => c.endsOn >= today).sort((a, b) => a.startsOn.localeCompare(b.startsOn))
  const range = (c) => (c.startsOn === c.endsOn ? fmtDate(c.startsOn, { weekday: 'short', day: 'numeric', month: 'short' })
    : `${fmtDate(c.startsOn, { day: 'numeric', month: 'short' })} – ${fmtDate(c.endsOn, { day: 'numeric', month: 'short' })}`)
  const onAdd = (e) => {
    e.preventDefault()
    if (!f.from || !f.to) return
    setAsking(closingImpact(s, (d) => d >= f.from && d <= f.to))
  }
  const confirm = () => {
    run(() => addClosedDates(f), null, (res) => {
      toast(res.classes ? t('closed.addedCancelled', { n: res.classes }) : t('closed.added'))
      setF({ from: '', to: '', note: '' })
      setAsking(null)
      setKey(key + 1)
    }, { inline: true })
  }
  return (
    <>
      <p className="card__label mt16">{t('closed.dates')}</p>
      {list.length === 0 ? <p className="small muted">{t('closed.none')}</p> : (
        <ul className="list">
          {list.map((c) => (
            <li key={c.id} className="list__row">
              <Icon name="calendar" size={18} />
              <div className="grow">
                <p className="list__title">{range(c)}</p>
                {c.note && <p className="small muted">{c.note}</p>}
              </div>
              <button type="button" className="iconbtn" aria-label={t('closed.remove', { date: range(c) })} onClick={() => run(() => deleteClosedDate(c.id), t('closed.removed'))}><Icon name="x" size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <form key={key} className="inline-form mt12" onSubmit={onAdd}>
        <div className="grid2">
          <label className="field" htmlFor="cd-from"><span>{t('schedule.from')}</span>
            <DateInput id="cd-from" min={today} required value={f.from} onChange={(e) => { setAsking(null); setF({ ...f, from: e.target.value, to: !f.to || e.target.value > f.to ? e.target.value : f.to }) }} />
          </label>
          <label className="field" htmlFor="cd-to"><span>{t('schedule.until')}</span>
            <DateInput id="cd-to" min={f.from || today} required value={f.to} onChange={(e) => { setAsking(null); setF({ ...f, to: e.target.value }) }} />
          </label>
        </div>
        <label className="field" htmlFor="cd-note"><span>{t('closed.note')}</span>
          <input id="cd-note" className="input" maxLength={120} placeholder={t('closed.notePh')} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
        </label>
        <p className="small muted">{t('closed.hint')}</p>
        {asking ? <CloseConfirm impact={asking} busy={busy} onConfirm={confirm} onBack={() => setAsking(null)} label={t('closed.add')} />
          : <SaveBar busy={busy} dirty={dirty && Boolean(f.note) && Boolean(f.from && f.to)} error={error} label={t('closed.add')} />}
      </form>
    </>
  )
}

const MODULES = [
  { key: 'modulePayroll', icon: 'users', name: 'payroll' },
  { key: 'moduleProfit', icon: 'trophy', name: 'profit' },
  { key: 'moduleSales', icon: 'horseHead', name: 'sales' },
  { key: 'moduleShop', icon: 'hanger', name: 'shop' },
]

/** Ajustes: closed days, and the owner's modules on or off. */
export default function AdminModules() {
  const { t } = useI18n()
  const s = useStore()
  const [run, busy] = useSave()
  const promote = s.settings?.promoteDemo !== false
  const current = { ...Object.fromEntries(MODULES.map((m) => [m.key, Boolean(s.settings?.[m.key])])), rentAll: s.settings?.rentAll !== false }
  const toggle = (key) => {
    const next = { ...current, [key]: !current[key] }
    run(() => saveModules(next), t(next[key] ? 'modules.turnedOn' : 'modules.turnedOff', { name: t(`modules.${MODULES.find((m) => m.key === key).name}.title`) }))
  }
  return (
    <div className="page">
      <h1 className="page__title">{t('modules.title')}</h1>
      <p className="small muted">{t('modules.intro')}</p>
      <ul className="list card">
        <li className="list__row">
          <span className="tile-icon"><Icon name="horseHead" size={20} /></span>
          <strong className="grow">{t('profiles.rentAll')}</strong>
          <label className="switch"><input type="checkbox" role="switch" checked={current.rentAll} disabled={busy}
            aria-label={t('profiles.rentAll')} onChange={() => run(() => saveModules({ ...current, rentAll: !current.rentAll }), t('edit.saved'))} /><span /></label>
        </li>
        {MODULES.map((m) => (
          <li key={m.key} className="list__row">
            <span className="tile-icon"><Icon name={m.icon} size={20} /></span>
            <div className="grow">
              <p className="list__title">{t(`modules.${m.name}.title`)}</p>
              <p className="small muted">{t(`modules.${m.name}.text`)}</p>
            </div>
            <label className="switch">
              <input type="checkbox" role="switch" checked={current[m.key]} disabled={busy} onChange={() => toggle(m.key)}
                aria-label={t(`modules.${m.name}.title`)} />
              <span aria-hidden="true" />
            </label>
          </li>
        ))}
      </ul>

      <SectionTitle icon="shield">{t('consents.title')}</SectionTitle>
      <ul className="list card">
        <li className="list__row">
          <div className="grow">
            <p className="list__title">{t('consents.requiredSetting')}</p>
            <p className="small muted">{t('consents.requiredSettingText')}</p>
          </div>
          <label className="switch"><input type="checkbox" role="switch" checked={s.settings?.consentsRequired !== false} disabled={busy}
            aria-label={t('consents.requiredSetting')} onChange={(e) => run(() => setConsentsRequired(e.target.checked), t('edit.saved'))} /><span aria-hidden="true" /></label>
        </li>
      </ul>

      <SectionTitle icon="chart">{t('integrations.title')}</SectionTitle>
      <p className="small muted">{t('integrations.intro')}</p>
      <ul className="list card" id="integraciones">
        {[['ga4', 'VITE_GA4_ID', TAG_IDS.ga4], ['gads', 'VITE_GADS_ID + VITE_GADS_LEAD_LABEL', TAG_IDS.gads && TAG_IDS.gadsLabel], ['clarity', 'VITE_CLARITY_ID', TAG_IDS.clarity], ['gsc', 'VITE_GSC_VERIFICATION', TAG_IDS.gsc]].map(([key, env, on]) => (
          <li key={key} className="list__row">
            <div className="grow">
              <p className="list__title">{t(`integrations.${key}`)}</p>
              {!on && <p className="small muted">{t('integrations.needs', { env })}</p>}
            </div>
            <span className={`chip ${on ? "is-active" : ""}`}>{t(on ? 'integrations.on' : 'integrations.off')}</span>
          </li>
        ))}
      </ul>

      <SectionTitle icon="sparkle">{t('promoteDemo.section')}</SectionTitle>
      <ul className="list card" id="entrada">
        <li className="list__row">
          <span className="tile-icon"><Icon name="sparkle" size={20} /></span>
          <div className="grow">
            <p className="list__title">{t('promoteDemo.title')}</p>
            <p className="small muted">{t('promoteDemo.text')}</p>
          </div>
          <label className="switch">
            <input type="checkbox" role="switch" checked={promote} disabled={busy} aria-label={t('promoteDemo.title')}
              onChange={() => run(() => savePromoteDemo(!promote), t(promote ? 'promoteDemo.off' : 'promoteDemo.on'))} />
            <span aria-hidden="true" />
          </label>
        </li>
      </ul>

      <SectionTitle icon="receipt">{t('reminders.title')}</SectionTitle>
      <div className="card" id="recordatorios"><ReminderSettings /></div>

      <SectionTitle icon="calendar">{t('closed.title')}</SectionTitle>
      <div className="card" id="cerrados">
        <p className="small muted">{t('closed.intro')}</p>
        <ClosedWeekdays />
        <ClosedDates />
      </div>
      <VersionLine />
    </div>
  )
}
