import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import {
  useStore, byId, familyRiders, consentDocs, docText, riderConsents, familyConsents, BUILTIN_DOCS,
  saveConsentDoc, setConsentDocActive, uploadClubFile, saveClubFile, deleteClubFile, clubFileUrl,
} from '../../data/store.js'
import { useBase } from '../Backend.jsx'
import { Icon } from '../../components/Icon.jsx'
import { SectionTitle } from '../../components/ui.jsx'
import { StatusPill } from '../../components/Colors.jsx'
import { Sheet } from '../../components/EditKit.jsx'
import { useToast } from '../../components/Toast.jsx'
import { DocText } from '../Consents.jsx'
import { todayKey, daysBetween } from '../../lib/time.js'

/** STEP-103: Documentos — the documents families sign in the app (edit = new version) and the club's own files. */

export const FILE_CATEGORIES = ['contract', 'paper_consent', 'insurance', 'permit', 'rules', 'other']
/** Days until a file expires (negative: expired), or null. */
export const daysToExpiry = (f) => (f.expiresOn ? daysBetween(todayKey(), f.expiresOn) : null)
export const expiringFiles = (s, within = 30) => (s.clubFiles || []).filter((f) => { const d = daysToExpiry(f); return d != null && d <= within })

function signedCount(s, doc) {
  const families = (s.families || []).filter((f) => f.active !== false)
  if (doc.scope === 'family') {
    const total = families.filter((f) => familyRiders(s, f.id).length).length
    const done = families.filter((f) => familyConsents(s, f.id).some((c) => c.doc.id === doc.id && c.status === 'signed')).length
    return [done, total]
  }
  const riders = families.flatMap((f) => familyRiders(s, f.id))
  return [riders.filter((r) => riderConsents(s, r.id).some((c) => c.doc.id === doc.id && c.status === 'signed')).length, riders.length]
}

export default function AdminDocuments() {
  const { t, lang } = useI18n()
  const s = useStore()
  const base = useBase()
  const toast = useToast()
  const [busy, setBusy] = useState(null)
  const docs = consentDocs(s, { all: true })
  const pause = async (d) => {
    setBusy(d.id)
    const res = await setConsentDocActive(d.id, d.active === false)
    setBusy(null)
    toast(res.ok ? t(d.active === false ? 'documents.resumed' : 'documents.paused') : t('errors.network'), res.ok ? undefined : 'error')
  }
  return (
    <div className="page">
      <h1 className="page__title">{t('documents.title')}</h1>
      <p className="small muted">{t('documents.intro')}</p>

      <div className="row between wrap gap-sm mt16">
        <SectionTitle icon="shield">{t('documents.toSign')}</SectionTitle>
        <Link className="btn btn--primary btn--sm" to={`${base}/direccion/documentos/nuevo`}><Icon name="plus" size={16} /> {t('documents.newDoc')}</Link>
      </div>
      <ul className="list card docs">
        {docs.map((d) => {
          const [done, total] = signedCount(s, d)
          return (
            <li key={d.id} className="list__row">
              <span className="tile-icon"><Icon name={d.id === 'ficha' ? 'heart' : d.id === 'imagen' ? 'camera' : d.scope === 'family' ? 'family' : 'shield'} size={20} /></span>
              <div className="grow">
                <p className="list__title">{docText(d, lang).title}</p>
                <p className="small muted">
                  {t('documents.version', { n: d.version })} · {t(d.scope === 'family' ? 'documents.perFamily' : 'documents.perRider')} · {t(d.required ? 'documents.required' : 'documents.optional')}
                  {d.active === false ? <> · <StatusPill status="neutral">{t('documents.pausedPill')}</StatusPill></> : <> · {t('documents.signedCount', { done, total })}</>}
                </p>
              </div>
              <div className="row gap-sm wrap">
                <Link className="btn btn--sm btn--outline" to={`${base}/direccion/documentos/${d.id}`}>{t('documents.edit')}</Link>
                <button type="button" className="btn btn--sm btn--outline" disabled={busy === d.id} onClick={() => pause(d)}>{t(d.active === false ? 'documents.resume' : 'documents.pause')}</button>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="small mt8"><Link className="tlink" to={`${base}/direccion/firmas`}>{t('documents.whoSigned')} →</Link></p>

      <ClubFiles />
    </div>
  )
}

/** Edit a document (a new version) or write a new one. */
export function DocEditor() {
  const { docId } = useParams()
  const { t } = useI18n()
  const s = useStore()
  const base = useBase()
  const nav = useNavigate()
  const toast = useToast()
  const isNew = docId === 'nuevo'
  const doc = isNew ? null : consentDocs(s, { all: true }).find((d) => d.id === docId)
  const builtin = doc && BUILTIN_DOCS.includes(doc.id)
  const sameEn = doc && doc.titleEn === doc.titleEs && doc.bodyEn === doc.bodyEs
  const [f, setF] = useState(() => ({
    titleEs: doc?.titleEs || '', bodyEs: doc?.bodyEs || '', titleEn: doc && !sameEn ? doc.titleEn : '', bodyEn: doc && !sameEn ? doc.bodyEn : '',
    scope: doc?.scope || 'rider', required: doc?.required ?? true,
  }))
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(false)
  if (!isNew && !doc) return <Navigate to={`${base}/direccion/documentos`} replace />
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const changed = !doc || ['titleEs', 'bodyEs', 'scope', 'required'].some((k) => f[k] !== doc[k]) || (f.titleEn || f.titleEs) !== doc.titleEn || (f.bodyEn || f.bodyEs) !== doc.bodyEn
  const save = async () => {
    setError('')
    if (f.titleEs.trim().length < 3 || f.bodyEs.trim().length < 20) return setError(t('documents.errText'))
    if (doc && !asking) return setAsking(true)
    setBusy(true)
    const res = await saveConsentDoc({ id: doc?.id, ...f })
    setBusy(false)
    if (!res.ok) return setError(t(res.code === 'docText' ? 'documents.errText' : 'errors.network'))
    toast(t(res.unchanged ? 'documents.unchanged' : isNew ? 'documents.created' : 'documents.newVersionSaved'))
    nav(`${base}/direccion/documentos`)
  }
  return (
    <div className="page doc-editor">
      <Link to={`${base}/direccion/documentos`} className="tlink"><Icon name="arrowLeft" size={16} /> {t('documents.title')}</Link>
      <h1 className="page__title">{isNew ? t('documents.newDoc') : t('documents.editTitle', { n: doc.version + 1 })}</h1>
      {doc && <p className="small muted">{t('documents.editNote')}</p>}
      <div className="card mt12">
        <label className="field"><span>{t('documents.titleEs')}</span><input value={f.titleEs} onChange={set('titleEs')} maxLength={160} /></label>
        <label className="field"><span>{t('documents.bodyEs')}</span><textarea rows={16} value={f.bodyEs} onChange={set('bodyEs')} /></label>
        <p className="small muted">{t('documents.formatHint')}</p>
        <details className="mt12">
          <summary className="tlink">{t('documents.english')}</summary>
          <p className="small muted">{t('documents.englishHint')}</p>
          <label className="field"><span>{t('documents.titleEn')}</span><input value={f.titleEn} onChange={set('titleEn')} maxLength={160} /></label>
          <label className="field"><span>{t('documents.bodyEn')}</span><textarea rows={12} value={f.bodyEn} onChange={set('bodyEn')} /></label>
        </details>
        {!builtin && <div className="grid2">
          <label className="field"><span>{t('documents.whoSigns')}</span>
            <select value={f.scope} onChange={set('scope')}><option value="rider">{t('documents.perRiderLong')}</option><option value="family">{t('documents.perFamilyLong')}</option></select></label>
          <label className="cradio field check"><input type="checkbox" checked={f.required} onChange={set('required')} /><span>{t('documents.requiredLong')}</span></label>
        </div>}
        <button type="button" className="btn btn--outline btn--sm mt12" onClick={() => setPreview(!preview)}>{t(preview ? 'documents.hidePreview' : 'documents.preview')}</button>
        {preview && <div className="card cdoc-box mt12"><h2>{f.titleEs}</h2><DocText body={f.bodyEs} /></div>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {asking
          ? <div className="danger-zone mt12" role="alertdialog" aria-label={t('documents.confirmTitle')}>
              <p><strong>{t('documents.confirmTitle')}</strong></p>
              <p className="small">{t('documents.confirmText', { n: doc.version + 1 })}</p>
              <div className="row gap-sm wrap mt8">
                <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={save}>{t('documents.confirmSave')}</button>
                <button type="button" className="btn btn--outline btn--sm" onClick={() => setAsking(false)}>{t('documents.keepEditing')}</button>
              </div>
            </div>
          : <button type="button" className="btn btn--primary btn--block mt12" disabled={busy || !changed} onClick={save}>{t(isNew ? 'documents.create' : 'documents.saveVersion')}</button>}
      </div>
    </div>
  )
}

/** Archivo: the club's own files (contracts, paper forms, insurance, permits…). Private: management only. */
function ClubFiles() {
  const { t, fmtDate } = useI18n()
  const s = useStore()
  const toast = useToast()
  const [editing, setEditing] = useState(null) // 'new' or a file
  const [cat, setCat] = useState('all')
  const files = (s.clubFiles || []).filter((f) => cat === 'all' || f.category === cat)
  const open = async (f) => {
    const w = window.open('', '_blank')
    const r = await clubFileUrl(f)
    if (r.ok) { if (w) w.location = r.url; else window.location.assign(r.url) } else { w?.close(); toast(t('errors.network'), 'error') }
  }
  return (
    <section className="mt16">
      <div className="row between wrap gap-sm">
        <SectionTitle icon="file">{t('documents.files')}</SectionTitle>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setEditing('new')}><Icon name="upload" size={16} /> {t('documents.upload')}</button>
      </div>
      <p className="small muted">{t('documents.filesIntro')}</p>
      <div className="chips mt8" role="group" aria-label={t('documents.category')}>
        {['all', ...FILE_CATEGORIES].map((c) => <button key={c} type="button" className={`chip ${cat === c ? 'is-active' : ''}`} aria-pressed={cat === c} onClick={() => setCat(c)}>{t(c === 'all' ? 'desk.all' : 'documents.cat.' + c)}</button>)}
      </div>
      {!files.length ? <p className="card small muted mt12">{t('documents.noFiles')}</p> : (
        <ul className="list card mt12">
          {files.map((f) => {
            const d = daysToExpiry(f)
            return (
              <li key={f.id} className="list__row">
                <span className="tile-icon"><Icon name="file" size={20} /></span>
                <div className="grow">
                  <p className="list__title">{f.title}</p>
                  <p className="small muted">{t('documents.cat.' + f.category)}
                    {f.familyId && ` · ${byId(s.families, f.familyId)?.name || ''}`}{f.horseId && ` · ${byId(s.horses, f.horseId)?.name || ''}`}
                    {f.docDate && ` · ${fmtDate(f.docDate, { day: 'numeric', month: 'short', year: 'numeric' })}`}
                    {d != null && <> · <StatusPill status={d < 0 ? 'overdue' : d <= 30 ? 'review' : 'paid'}>{d < 0 ? t('documents.expired') : t('documents.expiresIn', { date: fmtDate(f.expiresOn, { day: 'numeric', month: 'short', year: 'numeric' }) })}</StatusPill></>}
                  </p>
                </div>
                <div className="row gap-sm wrap">
                  <button type="button" className="btn btn--sm btn--outline" onClick={() => open(f)}>{t('documents.open')}</button>
                  <button type="button" className="btn btn--sm btn--outline" onClick={() => setEditing(f)}>{t('documents.edit')}</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {editing && <FileSheet file={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </section>
  )
}

function FileSheet({ file, onClose }) {
  const { t } = useI18n()
  const s = useStore()
  const toast = useToast()
  const [f, setF] = useState(() => ({ title: file?.title || '', category: file?.category || 'contract', familyId: file?.familyId || '', horseId: file?.horseId || '',
    docDate: file?.docDate || '', expiresOn: file?.expiresOn || '', notes: file?.notes || '' }))
  const [upload, setUpload] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDel, setConfirmDel] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async () => {
    setError('')
    if (!file && !upload) return setError(t('documents.errFile'))
    setBusy(true)
    const res = file ? await saveClubFile(file.id, f, upload) : await uploadClubFile(upload, f)
    setBusy(false)
    if (!res.ok) return setError(t(['fileTooBig', 'fileType', 'uploadFailed'].includes(res.code) ? 'documents.err.' + res.code : 'errors.network'))
    toast(t(file ? 'documents.fileSaved' : 'documents.fileAdded'))
    onClose()
  }
  const remove = async () => {
    setBusy(true)
    const res = await deleteClubFile(file.id)
    setBusy(false)
    if (!res.ok) return setError(t('errors.network'))
    toast(t('documents.fileDeleted'))
    onClose()
  }
  const families = (s.families || []).filter((x) => x.active !== false).sort((a, b) => a.name.localeCompare(b.name))
  const horses = [...(s.horses || [])].sort((a, b) => a.name.localeCompare(b.name))
  return (
    <Sheet title={t(file ? 'documents.editFile' : 'documents.upload')} onClose={onClose}>
      <label className="field"><span>{t(file ? 'documents.replaceFile' : 'documents.file')}</span>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png,.heic,.heif,.doc,.docx,application/pdf,image/*" onChange={(e) => {
          const x = e.target.files?.[0] || null; setUpload(x); if (x && !f.title) setF((v) => ({ ...v, title: x.name.replace(/\.[^.]+$/, '') }))
        }} /></label>
      {file && !upload && <p className="small muted">{t('documents.current', { name: file.fileName })}</p>}
      <label className="field"><span>{t('documents.fileTitle')}</span><input value={f.title} onChange={set('title')} maxLength={160} /></label>
      <label className="field"><span>{t('documents.category')}</span>
        <select value={f.category} onChange={set('category')}>{FILE_CATEGORIES.map((c) => <option key={c} value={c}>{t('documents.cat.' + c)}</option>)}</select></label>
      <div className="grid2">
        <label className="field"><span>{t('documents.family')}</span>
          <select value={f.familyId} onChange={set('familyId')}><option value="">{t('documents.none')}</option>{families.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label className="field"><span>{t('documents.horse')}</span>
          <select value={f.horseId} onChange={set('horseId')}><option value="">{t('documents.none')}</option>{horses.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      </div>
      <div className="grid2">
        <label className="field"><span>{t('documents.date')}</span><input type="date" value={f.docDate} onChange={set('docDate')} /></label>
        <label className="field"><span>{t('documents.expires')}</span><input type="date" value={f.expiresOn} onChange={set('expiresOn')} /></label>
      </div>
      <label className="field"><span>{t('documents.notes')}</span><textarea rows={2} value={f.notes} onChange={set('notes')} maxLength={600} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="button" className="btn btn--primary btn--block mt12" disabled={busy} onClick={save}>{t(busy ? 'documents.saving' : file ? 'documents.save' : 'documents.upload')}</button>
      {file && (confirmDel
        ? <div className="danger-zone mt12" role="alertdialog"><p className="small">{t('documents.deleteAsk', { name: file.title })}</p>
            <div className="row gap-sm"><button type="button" className="btn btn--sm btn--dangerSolid" disabled={busy} onClick={remove}>{t('documents.delete')}</button>
              <button type="button" className="btn btn--sm btn--outline" onClick={() => setConfirmDel(false)}>{t('documents.keep')}</button></div></div>
        : <button type="button" className="btn btn--outline btn--sm mt12" onClick={() => setConfirmDel(true)}><Icon name="x" size={16} /> {t('documents.delete')}</button>)}
    </Sheet>
  )
}
