import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useBase } from '../Backend.jsx'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useStore, saveInstructor, teamPhotoUrl, occurrencesFor, moduleOn, byId } from '../../data/store.js'
import { addDays, todayKey, weekStart } from '../../lib/time.js'
import { waTo } from '../../lib/phone.js'
import { Portrait, disciplineLabels } from '../../components/TeamProfile.jsx'
import { PersonPicker } from '../../components/Picker.jsx'
import { SaveBar, Sheet, useFormState, useDiscardGuard } from '../../components/EditKit.jsx'
import { SectionTitle } from '../../components/ui.jsx'
import { GroomHorses } from './Stable.jsx'
import { EmployeeForm } from './Payroll.jsx'
import { Editor } from './Team.jsx'
import { useSave } from './useSave.js'

function ContactEditor({ person, section, close }) {
  const { t } = useI18n()
  const [f, set, dirty] = useFormState(person)
  const [guard, dialog] = useDiscardGuard(dirty)
  const [run, busy, error] = useSave()
  return <Sheet title={t('profiles.' + section)} onClose={() => guard(close)}>
    <form className="inline-form" onSubmit={(e) => {
      e.preventDefault()
      run(() => saveInstructor(f), t('edit.saved'), close, { inline: true })
    }}>
      {(section === 'notes' ? ['notes'] : ['phone', 'email']).map((key) => {
        const Field = key === 'notes' ? 'textarea' : 'input'
        return <label key={key} className="field"><span>{t('profiles.' + key)}</span>
          <Field type={key === 'phone' ? 'tel' : 'email'} className="input" value={f[key] || ''} onChange={(e) => set({ ...f, [key]: e.target.value })} />
        </label>
      })}
      <SaveBar busy={busy} dirty={dirty} error={error} onCancel={close} />
    </form>{dialog}
  </Sheet>
}

function Pay({ person }) {
  const { t, fmtMoney, fmtDate } = useI18n()
  const base = useBase() + '/direccion/'
  const s = useStore()
  const [edit, setEdit] = useState(false)
  const [run, busy] = useSave()
  const employee = byId(s.employees || [], person.employeeId)
  const link = (id) => run(() => saveInstructor({ ...person, employeeId: id }), t('edit.saved'), () => setEdit(false))
  const payments = (s.salaryPayments || []).filter((p) => p.employeeId === employee?.id)
    .sort((a, b) => b.paidOn.localeCompare(a.paidOn)).slice(0, 3)
  const enabled = moduleOn(s, 'modulePayroll')
  return <>
    <SectionTitle action={enabled && <button className="link" onClick={() => setEdit(true)}>{t('more.profile.edit')}</button>}>{t('profiles.pay')}</SectionTitle>
    <div className="card inline-form">
      {!enabled ? <Link className="link" to={base + 'ajustes'}>{t('profiles.enablePay')}</Link> : <>
        {employee && <>
          <strong>{employee.name} · {fmtMoney(employee.salary)} · {t('payroll.freq.' + employee.frequency)}</strong>
          <p>{t('payroll.nextPay')} · {fmtDate(employee.nextPayDate)}</p>
          {payments.map((p) => <p key={p.id}>{fmtDate(p.paidOn)} · {fmtMoney(p.amount)}</p>)}
          <Link className="link" to={base + 'nomina?id=' + employee.id + '#employee-' + employee.id}>{t('profiles.seePay')} →</Link>
        </>}
        {(!employee || edit) && !busy && <>
          <PersonPicker placeholder={t('profiles.linkPay')} items={s.employees.filter((e) => !s.instructors.some((i) => i.employeeId === e.id)).map((e) => ({ ...e, subtitle: t('payroll.roles.' + e.role) }))}
            resolve={teamPhotoUrl} onPick={(e) => link(e.id)}
            filter={(e) => e.active !== false} />
          {!employee && !edit && <button className="link" onClick={() => setEdit(true)}>{t('profiles.createPay')}</button>}
        </>}
        {edit && <EmployeeForm employee={employee || { name: person.name, role: ['groom','instructor'].includes(person.role) ? person.role : 'other', salary: '', frequency: 'quincenal', nextPayDate: todayKey(), workingDays: '', active: true }}
          onCancel={() => setEdit(false)} onDone={({ id }) => employee ? setEdit(false) : link(id)} />}
      </>}
    </div>
  </>
}

export default function PersonProfile() {
  const { id } = useParams()
  const { t, lang, fmtDate, fmtTime } = useI18n()
  const s = useStore()
  const base = useBase() + '/direccion/'
  const [edit, setEdit] = useState(null)
  const p = byId(s.instructors, id)
  const close = () => setEdit(null)
  const button = (section) => <button className="link" onClick={() => setEdit(section)}>{t('more.profile.edit')}</button>
  const back = <Link className="link backlink" to={base + 'equipo'}>← {t('team.heading')}</Link>
  if (!p) return back
  const photos = [p.photo, p.photoRiding].filter(Boolean)
  const start = weekStart(todayKey())
  const classes = Array.from({ length: 7 }, (_, i) => occurrencesFor(s, addDays(start, i)))
    .flat().filter((o) => !o.cancellation && o.slot.instructorId === id)
  return <div className="page">
    {back}
    <SectionTitle action={button('photos')}>{t('horses.photos')}</SectionTitle>
    {photos.length ? <div className="staff-thumbs">{photos.map((photo) => <a key={photo} href={teamPhotoUrl(photo)} target="_blank" rel="noreferrer"><img alt={p.name} src={teamPhotoUrl(photo)} /></a>)}</div> : <Portrait />}
    <div className="row between staff-title"><h1 className="page__title">{p.name}</h1>{button('details')}</div>
    <p>{[...new Set([t('team.' + p.role), lang === 'es' ? p.titleEs : p.titleEn, disciplineLabels(p, t)].filter(Boolean))].join(' · ')}</p>
    <p>{lang === 'es' ? p.bioEs : p.bioEn}</p>
    <SectionTitle action={button('contact')}>{t('profiles.contact')}</SectionTitle>
    <div className="card row wrap gap-sm">
      {p.phone && <>{p.phone} <a className="btn btn--sm" href={'tel:' + p.phone}>{t('profiles.call')}</a>
        {waTo(p.phone) && <a className="btn btn--sm" href={waTo(p.phone)}>{t('profiles.wa')}</a>}</>}
      {p.email && <a className="link" href={'mailto:' + p.email}>{p.email}</a>}
      {!p.email && !p.phone && '—'}
    </div>
    {p.role === 'groom' && <>
      <SectionTitle>{t('profiles.hisHorses')}</SectionTitle>
      <div className="card inline-form"><GroomHorses person={p} /></div>
    </>}
    {['owner','instructor'].includes(p.role) && <>
      <SectionTitle action={<Link className="link" to={base + 'horario'}>{t('more.profile.edit')}</Link>}>{t('profiles.week')}</SectionTitle>
      <div className="card inline-form">{classes.length ? classes.map(({ slot, date }) =>
        <p key={date + slot.id}>{fmtDate(date)} · {fmtTime(slot.time)} · {t('levels.' + slot.level)}</p>) : '—'}</div>
    </>}
    <Pay person={p} />
    <SectionTitle action={button('notes')}>{t('profiles.notes')}</SectionTitle>
    <div className="card">{p.notes || '—'}</div>
    {edit && (['notes','contact'].includes(edit) ? <ContactEditor person={p} section={edit} close={close} /> : <Editor person={p} section={edit} close={close} />)}
  </div>
}
