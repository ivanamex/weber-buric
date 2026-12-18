import { useNavigate } from 'react-router-dom'
import { useBase } from '../Backend.jsx'
import { PersonPicker } from '../../components/Picker.jsx'
import { LetterBar, firstLetter } from '../../components/Letters.jsx'
import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useStore, saveInstructor, uploadTeamPhoto, teamPhotoUrl } from '../../data/store.js'
import { resizePhoto } from '../../lib/resizePhoto.js'
import { Portrait, PublicFields, ProfileSwitch, disciplineLabels } from '../../components/TeamProfile.jsx'
import { SaveBar, Sheet, useFormState, useDiscardGuard } from '../../components/EditKit.jsx'
import { DataTable, useDesktop, useDeskAction, useDeskSearch } from '../../components/Desk.jsx'
import { useSave } from './useSave.js'

const roles = ['owner', 'instructor', 'groom', 'staff', 'office']
const disciplines = ['jumping', 'dressage', 'basics', 'ponies', 'therapy']
const empty = { name: '', role: 'instructor', active: true, public: false, disciplines: [] }

export function Editor({ person, close, section }) {
  const { t } = useI18n()
  const [f, setF, dirty] = useFormState(person)
  const [guard, dialog] = useDiscardGuard(dirty)
  const [run, busy, error] = useSave()
  const set = (patch) => setF((prev) => ({ ...prev, ...patch }))
  const selected = f.disciplines || []
  const photo = (key, index, file) => {
    if (!file || busy) return
    run(async () => {
      const small = await resizePhoto(file)
      const result = await uploadTeamPhoto(small.file)
      if (result.ok) {
        const photosBg = [...(f.photosBg || [])]
        photosBg[index] = small.bg
        set({ [key]: result.path, photosBg })
      }
      return result
    }, null, null, { inline: true })
  }
  return <Sheet title={person.name || t('team.add')} onClose={() => !busy && guard(close)}>
    <form className="inline-form" onSubmit={(e) => {
      e.preventDefault()
      run(() => saveInstructor(f), t('schedule.saved'), close, { inline: true })
    }}>
      {section !== 'photos' && <>
      <h3>{t('horseProfile.basics')}</h3>
      <label className="field"><span>{t('schedule.name')}</span>
        <input className="input" required pattern=".*\S.*" value={f.name} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <label className="field"><span>{t('team.role')}</span>
        <select className="input" value={f.role || 'instructor'} onChange={(e) => set({ role: e.target.value })}>
          {roles.map((r) => <option key={r} value={r}>{t('team.' + r)}</option>)}
        </select>
      </label>
      {['titleEs', 'titleEn'].map((key) => <label className="field" key={key}><span>{t('team.' + key)}</span>
        <input className="input" value={f[key] || ''} onChange={(e) => set({ [key]: e.target.value })} />
      </label>)}
      <div className="field"><span>{t('team.disciplines')}</span>
        <div className="row wrap gap-sm">
          {disciplines.map((d) => {
            const on = selected.includes(d)
            return <button type="button" key={d} aria-pressed={on} className={on ? 'chip is-active' : 'chip'}
              onClick={() => set({ disciplines: on ? selected.filter((v) => v !== d) : [...selected, d] })}>{t('disciplines.' + d)}</button>
          })}
        </div>
      </div>
      <label className="field"><span>{t('team.years')}</span>
        <input className="input" type="number" min="0" value={f.years ?? ''} onChange={(e) => set({ years: e.target.value })} />
      </label>
      <ProfileSwitch label={t('schedule.activeLabel')} checked={f.active !== false} onChange={(active) => set({ active })} />
      <PublicFields value={f} set={set} />
      </>}
      {section !== 'details' && <>
      <h3>{t('horses.photos')}</h3>
      <div className="staff-pair">
        {['photo', 'photoRiding'].map((key, index) => <label key={key} className="staff-drop"
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); photo(key, index, e.dataTransfer.files[0]) }}>
          {f[key] ? <img src={teamPhotoUrl(f[key])} alt="" /> : <Portrait />}
          {t('team.' + key)}
          <input className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
            onChange={(e) => { photo(key, index, e.target.files[0]); e.target.value = '' }} />
        </label>)}
      </div>
      </>}
      <SaveBar busy={busy} dirty={dirty} onCancel={close} error={error} />
    </form>
    {dialog}
  </Sheet>
}

export default function Team() {
  const { t } = useI18n()
  const { instructors } = useStore()
  const desktop = useDesktop()
  const [editing, edit] = useState(null)
  const q = useDeskSearch(t('schedule.name'))
  const base = useBase()
  const navigate = useNavigate()
  const [filter, setFilter] = useState('all')
  const [letter, setLetter] = useState(null)
  const [all, setAll] = useState(false)
  const open = (person) => navigate(base + '/direccion/equipo/' + person.id)
  const rows = instructors.filter((i) => filter === 'all' || (filter === 'teachers' ? ['owner','instructor'].includes(i.role) : filter === 'staff' ? ['staff','office'].includes(i.role) : i.role === filter)).filter((i) => !q || i.name.toLowerCase().includes(q)).filter((i) => !letter || firstLetter(i.name) === letter).sort((a, b) => (a.sort ?? 100) - (b.sort ?? 100))
  const add = () => edit(empty)
  useDeskAction({ label: t('team.add'), icon: 'plus', onClick: add }, [t])
  const yes = (value) => t(value ? 'horseProfile.yes' : 'horseProfile.no')
  const columns = [
    { key: 'name', label: t('schedule.name'), render: (i) => <span className="row gap-sm"><Portrait path={i.photo} />{i.name}</span> },
    { key: 'role', label: t('team.role'), value: (i) => t('team.' + (i.role || 'instructor')) },
    { key: 'disciplines', label: t('team.disciplines'), value: (i) => disciplineLabels(i, t) },
    { key: 'active', label: t('schedule.activeLabel'), value: (i) => yes(i.active !== false) },
    { key: 'public', label: t('team.web'), value: (i) => yes(i.public) },
  ]
  return <>
    <PersonPicker items={instructors} resolve={teamPhotoUrl} placeholder={t('profiles.findTeam')} onPick={open} />
    <div className="row gap-sm wrap">
      {['all','teachers','groom','staff'].map((key) => <button key={key} className={'chip' + (filter === key ? ' is-active' : '')} aria-pressed={filter === key} onClick={() => setFilter(key)}>
        {t(({ all: 'desk.all', teachers: 'profiles.teachers', groom: 'stable.grooms', staff: 'team.staff' })[key])}
      </button>)}
    </div>
    <LetterBar names={instructors.map((i) => i.name)} value={letter} onChange={setLetter} />
    {desktop ? <DataTable rows={rows} columns={columns} onRow={open} selected={editing?.id} /> : <>
      <button className="btn btn--primary" onClick={add}>{t('team.add')}</button>
      <div className="card">
        {(all ? rows : rows.slice(0, 12)).map((i) => <button key={i.id} className="staff-row list__row" onClick={() => open(i)}>
          <Portrait path={i.photo} />
          <span><strong>{i.name}</strong><br />{[columns[1].value(i), columns[2].value(i)].filter(Boolean).join(' · ')}
            <br /><small>{columns.slice(3).map((c) => c.label + ' ' + c.value(i)).join(' · ')}</small>
          </span>
        </button>)}
        {!all && rows.length > 12 && <button type="button" className="btn btn--outline btn--sm list__more-btn" onClick={() => setAll(true)}>{t('desk.seeAll', { n: rows.length })}</button>}
      </div>
    </>}
    {editing && <Editor person={editing} close={() => edit(null)} />}
  </>
}
