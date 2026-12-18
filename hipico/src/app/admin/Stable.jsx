import { Link } from 'react-router-dom'
import { useBase } from '../Backend.jsx'
import { HorsePicker, PersonPicker } from '../../components/Picker.jsx'
import { Icon } from '../../components/Icon.jsx'
import { ProfileSwitch } from '../../components/TeamProfile.jsx'
import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { useStore, updateHorses, teamPhotoUrl, horsePhotoUrl } from '../../data/store.js'
import { tags } from '../../components/HorseTags.jsx'
import { HorseAvatar } from '../../components/Colors.jsx'
import { FilterRow } from '../../components/Desk.jsx'
import { useSave } from './useSave.js'

export function GroomSelect({ value, onChange, first }) {
  const { instructors } = useStore()
  const { t } = useI18n()
  return <div className="field"><span>{t('team.groom')}</span>
    <PersonPicker items={instructors} resolve={teamPhotoUrl} filter={(i) => i.role === 'groom'} value={value}
      clearable placeholder={first || t('profiles.findPerson')} onPick={(i) => onChange(i?.id || '')} />
  </div>
}

export function StableFields({ f, set }) {
  const { t } = useI18n()
  const selected = f.tags || []
  return <>
    {!f.id && <>
    <GroomSelect value={f.groomId} onChange={(groomId) => set({ groomId, groomNote: '' })} />
    <label className="field"><span>{t('stable.note')}</span>
      <input className="input" value={f.groomNote || ''} onChange={(e) => set({ groomNote: e.target.value })} />
    </label>
    </>}
    <div className="field"><span>{t('stable.tags')}</span>
      <div className="row wrap gap-sm">
        {tags.map((tag) => {
          const on = selected.includes(tag)
          return <button key={tag} type="button" aria-pressed={on} className={'chip' + (on ? ' is-active' : '')}
            onClick={() => set({ tags: on ? selected.filter((v) => v !== tag) : [...selected, tag] })}>{t('stable.' + tag)}</button>
        })}
      </div>
    </div>
    {!f.id && <>
    <ProfileSwitch label={t('profiles.noRent')} checked={!!f.noRent} onChange={(noRent) => set({ noRent })} />
    <label className="field"><span>{t('stable.terms')}</span>
      <textarea className="input" rows={2} value={f.rentTerms || ''} onChange={(e) => set({ rentTerms: e.target.value })} />
    </label>
    </>}
  </>
}

export function GroomHorses({ person }) {
  const { t } = useI18n()
  const { horses, instructors } = useStore()
  const base = useBase()
  const [run, busy] = useSave()
  const move = (horseId, groomId) => !busy && run(() => updateHorses([horseId], { groomId }), t('schedule.saved'))
  return <>
    <div className="staff-grid">
      {horses.filter((h) => h.groomId === person.id).map((h) =>
        <div className="row gap-sm" key={h.id}>
          <Link className="link grow" to={base + '/direccion/caballos/' + h.id} state={{ from: { label: person.name } }}>
            <HorseAvatar horse={h} /> {h.name}
          </Link>
          <button type="button" className="iconbtn" aria-label={t('stable.remove') + ' ' + h.name} disabled={busy} onClick={() => move(h.id, null)}><Icon name="x" size={16} /></button>
        </div>)}
    </div>
    <HorsePicker items={horses} people={instructors} resolve={horsePhotoUrl} filter={(h) => h.groomId !== person.id}
      placeholder={t('schedule.addHorse')} onPick={(h) => move(h.id, person.id)} />
  </>
}

export function StableTools({ params, change, ids, clear }) {
  const { t } = useI18n()
  const [groomId, setGroom] = useState('')
  const [tag, setTag] = useState('')
  const [run, busy] = useSave()
  const apply = (patch) => run(() => updateHorses(ids, patch), t('schedule.saved'), clear)
  return <>
    <GroomSelect value={params.get('caballerango')} first={t('desk.all')} onChange={(id) => change('caballerango', id)} />
    <FilterRow label={t('stable.tags')}>
      {['', ...tags, 'none'].map((v) => {
        const on = (params.get('etiqueta') || '') === v
        return <button key={v} type="button" className={'chip' + (on ? ' is-active' : '')} aria-pressed={on}
          onClick={() => change('etiqueta', v)}>{t(v ? 'stable.' + v : 'desk.all')}</button>
      })}
    </FilterRow>
    {ids.length > 0 && <div className="card grid2">
      <div className="inline-form">
        <GroomSelect value={groomId} onChange={setGroom} />
        <button className="btn btn--slate" disabled={busy || !groomId} onClick={() => apply({ groomId })}>{t('stable.assign')} ({ids.length})</button>
      </div>
      <div className="inline-form">
        <label className="field"><span>{t('stable.tags')}</span>
          <select className="input" value={tag} onChange={(e) => setTag(e.target.value)}>
            <option value="">—</option>
            {tags.map((v) => <option key={v} value={v}>{t('stable.' + v)}</option>)}
          </select>
        </label>
        <button className="btn btn--slate" disabled={busy || !tag} onClick={() => apply({ tag })}>{t('stable.apply')} ({ids.length})</button>
      </div>
    </div>}
  </>
}
