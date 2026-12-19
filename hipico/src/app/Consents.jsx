import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../i18n/I18nProvider.jsx'
import {
  useStore, byId, familyRiders, consentDocs, riderConsents, familyConsents, missingConsents, familyConsentGaps, docText, docRow, docBlocks,
  signConsent, idPhotoUrl, consentsRequired,
} from '../data/store.js'
import { useBase } from './Backend.jsx'
import { Icon } from '../components/Icon.jsx'
import { SectionTitle } from '../components/ui.jsx'
import { StatusPill } from '../components/Colors.jsx'
import { useToast } from '../components/Toast.jsx'
import { SignaturePad } from '../components/SignaturePad.jsx'
import { consentPdf, deliverPdf } from '../lib/consentPdf.js'
import { CONTACT } from '../site/content.js'

/** STEP-98: consent forms. The same screens serve the family (/familia/firmas) and the club's tablet (/direccion/firmas). */

const TONE = { signed: 'paid', pending: 'pending', new: 'review', renew: 'review' }
const ERR = ['consentOutdated', 'consentName', 'consentRelation', 'consentMinor', 'consentSignature', 'consentId', 'consentContact', 'consentChoice', 'forbidden', 'uploadFailed', 'fileTooBig']
const BLOOD = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']

export function DocText({ body }) {
  return <div className="cdoc">{docBlocks(body).map((b, i) => b.t === 'h' ? <h3 key={i}>{b.text}</h3>
    : b.t === 'ul' ? <ul key={i}>{b.items.map((x, j) => <li key={j}>{x}</li>)}</ul> : <p key={i}>{b.text}</p>)}</div>
}

/** One rider's documents with their status and the button to sign or see each. */
export function RiderConsents({ rider, admin, items }) {
  const { t, lang, fmtInstant } = useI18n()
  const s = useStore()
  const base = useBase()
  const zone = admin ? 'direccion' : 'familia'
  const list = items || riderConsents(s, rider.id)
  if (!list.length) return null
  return (
    <ul className="list card consents">
      {list.map(({ doc, signature, status }) => (
        <li key={doc.id} className="list__row">
          <span className="tile-icon"><Icon name={doc.id === 'ficha' ? 'heart' : doc.id === 'imagen' ? 'camera' : doc.scope === 'family' ? 'family' : 'shield'} size={20} /></span>
          <div className="grow">
            <p className="list__title">{docText(doc, lang).title}{!doc.required && <span className="muted small"> · {t('consents.optional')}</span>}</p>
            <p className="small"><StatusPill status={TONE[status]}>{t('consents.status.' + status)}</StatusPill>
              {signature && <span className="muted"> {t('consents.signedOn', { date: fmtInstant(signature.signedAt, { day: 'numeric', month: 'short', year: 'numeric' }) })}</span>}
              {doc.id === 'imagen' && signature && <span className="muted"> · {t(signature.answers?.allow ? 'consents.imageYes' : 'consents.imageNo')}</span>}</p>
          </div>
          <div className="row gap-sm wrap">
            {signature && <Link className="btn btn--sm btn--outline" to={`${base}/${zone}/firmas/ver/${signature.id}`}>{t('consents.view')}</Link>}
            {(status !== 'signed' || doc.id === 'imagen' || doc.id === 'ficha') && <Link className={`btn btn--sm ${status === 'signed' ? 'btn--outline' : 'btn--primary'}`} to={`${base}/${zone}/firmas/${rider.id}/${doc.id}`}>
              {t(status === 'signed' ? 'consents.update' : admin ? 'consents.signAtClub' : 'consents.sign')}</Link>}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Inicio: what is still to sign, one line, straight to the forms. */
export function ConsentsBanner() {
  const { t } = useI18n()
  const s = useStore()
  const base = useBase()
  const gaps = familyConsentGaps(s, s.session?.familyId)
  if (!gaps.length) return null
  return (
    <Link to={`${base}/familia/firmas`} className="card consent-banner">
      <span className="tile-icon"><Icon name="shield" size={20} /></span>
      <span className="grow"><strong>{t('consents.bannerTitle')}</strong>
        <span className="small muted">{t(consentsRequired(s) ? 'consents.bannerTextBlock' : 'consents.bannerText', { names: gaps.map((g) => g.rider.name).join(', ') })}</span></span>
      <Icon name="chevronRight" size={18} />
    </Link>
  )
}

/** Reservar: no class until the forms are signed (when the club asks for it). */
export function ConsentsGate({ riderId, children }) {
  const { t } = useI18n()
  const s = useStore()
  const base = useBase()
  const rider = byId(s.riders, riderId)
  const missing = rider && consentsRequired(s) ? missingConsents(s, riderId) : []
  if (!missing.length) return children
  return (
    <div className="card consent-gate">
      <Icon name="shield" size={26} />
      <h2>{t('consents.gateTitle', { name: rider.name })}</h2>
      <p className="muted">{t('consents.gateText')}</p>
      <Link className="btn btn--primary" to={`${base}/familia/firmas`}>{t('consents.gateCta')}</Link>
    </div>
  )
}

/** Family: every rider and their documents. Management: who still has to sign. */
export function ConsentsPage({ admin = false }) {
  const { t } = useI18n()
  const s = useStore()
  const riders = admin ? [] : familyRiders(s, s.session.familyId)
  if (admin) return <AdminConsents />
  return (
    <div className="page">
      <h1 className="page__title">{t('consents.title')}</h1>
      <p className="small muted">{t('consents.intro')}</p>
      {riders[0] && familyConsents(s, s.session.familyId).length > 0 && <section><SectionTitle icon="family">{t('consents.forFamily')}</SectionTitle>
        <RiderConsents rider={riders[0]} items={familyConsents(s, s.session.familyId)} /></section>}
      {riders.map((r) => <section key={r.id}><SectionTitle icon="helmet">{r.name}</SectionTitle><RiderConsents rider={r} /></section>)}
    </div>
  )
}

function AdminConsents() {
  const { t } = useI18n()
  const s = useStore()
  const [q, setQ] = useState('')
  const families = (s.families || []).filter((f) => f.active !== false)
  const rows = families.flatMap((f) => familyRiders(s, f.id).map((r, i) => ({ f, r, first: i === 0, gaps: missingConsents(s, r.id).length })))
    .filter(({ f, r }) => !q || `${f.name} ${f.contact} ${r.name}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.gaps - a.gaps || a.r.name.localeCompare(b.r.name))
  const pending = rows.filter((x) => x.gaps).length
  return (
    <div className="page">
      <h1 className="page__title">{t('consents.title')}</h1>
      <p className="small muted">{t('consents.adminIntro', { n: pending })}</p>
      <label className="field"><span>{t('consents.search')}</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {rows.map(({ f, r }) => <section key={r.id}><SectionTitle icon="helmet">{r.name} · <span className="muted">{f.name}</span></SectionTitle>
        <RiderConsents rider={r} admin items={[...riderConsents(s, r.id), ...familyConsents(s, f.id)]} /></section>)}
    </div>
  )
}

/** Sign one document for one rider: full text, the form's fields, who signs, ID, finger signature. */
export function ConsentSign({ admin = false }) {
  const { riderId, docId } = useParams()
  const { t, lang } = useI18n()
  const s = useStore()
  const base = useBase()
  const nav = useNavigate()
  const toast = useToast()
  const zone = admin ? 'direccion' : 'familia'
  const rider = byId(s.riders, riderId)
  const doc = consentDocs(s).find((d) => d.id === docId)
  const famSigs = useMemo(() => (s.consentSignatures || []).filter((x) => x.familyId === rider?.familyId)
    .sort((a, b) => b.signedAt.localeCompare(a.signedAt)), [s.consentSignatures, rider?.familyId])
  const familyDoc = doc?.scope === 'family'
  const lastSame = famSigs.find((x) => (familyDoc ? !x.riderId : x.riderId === riderId) && x.documentId === docId)
  const lastAny = famSigs[0]
  const minor = !familyDoc && rider?.age != null && rider.age < 18
  const [relation, setRelation] = useState(lastSame?.signerRelation || lastAny?.signerRelation || (rider?.age >= 18 ? 'self' : ''))
  const [name, setName] = useState(lastSame?.signerName || lastAny?.signerName || '')
  const knownId = famSigs.find((x) => x.signerName.toLowerCase() === name.trim().toLowerCase().replace(/\s+/g, ' ') && x.idPath)?.idPath
  const [newId, setNewId] = useState(false)
  const [idFile, setIdFile] = useState(null)
  const [answers, setAnswers] = useState(() => {
    const base = lastSame?.answers ? structuredClone(lastSame.answers) : docId === 'ficha' ? { contact1: {}, contact2: {} } : {}
    const known = famSigs.find((x) => x.riderId === riderId && x.answers?.riderFullName)?.answers.riderFullName
    return { ...base, riderFullName: base.riderFullName || known || '' }
  })
  const [read, setRead] = useState(false)
  const [signature, setSignature] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { if (relation === 'self' && !name && rider) setName(rider.name) }, [relation]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!rider || !doc) return <Navigate to={`${base}/${zone}/firmas`} replace />
  if (!admin && rider.familyId !== s.session.familyId) return <Navigate to={`${base}/familia/firmas`} replace />
  const text = docText(doc, lang === 'en' ? 'en' : 'es')
  const set = (k, v) => setAnswers((a) => ({ ...a, [k]: v }))
  const setC = (c, k, v) => setAnswers((a) => ({ ...a, [c]: { ...(a[c] || {}), [k]: v } }))
  const useKnown = knownId && !newId
  const submit = async () => {
    setError('')
    if (!read) return setError(t('consents.errors.read'))
    if (!familyDoc && String(answers.riderFullName || '').trim().split(/\s+/).length < 2) return setError(t('consents.errors.riderName'))
    if (docId === 'imagen' && typeof answers.allow !== 'boolean') return setError(t('consents.errors.consentChoice'))
    // Catch incomplete forms before sending a copy of the signer's ID.
    const signer = name.trim().replace(/\s+/g, ' ')
    if (signer.length < 5 || !signer.includes(' ')) return setError(t('consents.errors.consentName'))
    if (!relation) return setError(t('consents.errors.consentRelation'))
    if (minor && relation === 'self') return setError(t('consents.errors.consentMinor'))
    if (!signature || signature.length < 400 || signature.length > 400000) return setError(t('consents.errors.consentSignature'))
    if (docId === 'ficha' && (!answers.contact1?.name?.trim() || String(answers.contact1?.phone || '').replace(/\D/g, '').length < 8)) {
      return setError(t('consents.errors.consentContact'))
    }
    setBusy(true)
    const res = await signConsent({ riderId, docId, version: doc.version, lang: lang === 'en' ? 'en' : 'es', signerName: name, relation, signature,
      idFile: useKnown ? null : idFile, idPath: useKnown ? knownId : null, answers })
    setBusy(false)
    if (!res.ok) return setError(t(ERR.includes(res.code) ? 'consents.errors.' + res.code : 'errors.network'))
    toast(t('consents.signed', { doc: text.title, name: familyDoc ? byId(s.families, rider.familyId)?.name || '' : rider.name }))
    nav(`${base}/${zone}/firmas`)
  }
  return (
    <div className="page consent-sign">
      <Link to={`${base}/${zone}/firmas`} className="tlink"><Icon name="arrowLeft" size={16} /> {t('consents.title')}</Link>
      <h1 className="page__title">{text.title}</h1>
      <p className="small muted">{familyDoc ? t('consents.forFamilyName', { name: byId(s.families, rider.familyId)?.name || '' }) : t('consents.forRider', { name: rider.name })}{admin && ` · ${t('consents.atClubNote')}`}</p>
      <div className="card cdoc-box" tabIndex={0} aria-label={text.title}><DocText body={text.body} /></div>

      {docId === 'ficha' && <div className="card mt12">
        <SectionTitle icon="heart">{t('consents.ficha.title')}</SectionTitle>
        <label className="field"><span>{t('consents.ficha.bloodType')}</span>
          <select value={answers.bloodType || ''} onChange={(e) => set('bloodType', e.target.value)}>
            <option value="">{t('consents.ficha.unknown')}</option>{BLOOD.map((b) => <option key={b}>{b}</option>)}
          </select></label>
        {['allergies', 'conditions', 'medication', 'notes'].map((k) => <label key={k} className="field"><span>{t('consents.ficha.' + k)}</span>
          <textarea rows={2} value={answers[k] || ''} onChange={(e) => set(k, e.target.value)} placeholder={t('consents.ficha.none')} maxLength={600} /></label>)}
        <label className="field"><span>{t('consents.ficha.insurance')}</span><input value={answers.insurance || ''} onChange={(e) => set('insurance', e.target.value)} maxLength={160} /></label>
        {['contact1', 'contact2'].map((c, i) => <fieldset key={c} className="cfieldset">
          <legend>{t(i ? 'consents.ficha.contact2' : 'consents.ficha.contact1')}</legend>
          <div className="grid2">
            <label className="field"><span>{t('consents.ficha.cName')}</span><input value={answers[c]?.name || ''} onChange={(e) => setC(c, 'name', e.target.value)} autoComplete="off" /></label>
            <label className="field"><span>{t('consents.ficha.cRelation')}</span><input value={answers[c]?.relation || ''} onChange={(e) => setC(c, 'relation', e.target.value)} /></label>
          </div>
          <label className="field"><span>{t('consents.ficha.cPhone')}</span><input type="tel" inputMode="tel" value={answers[c]?.phone || ''} onChange={(e) => setC(c, 'phone', e.target.value)} /></label>
        </fieldset>)}
      </div>}

      {docId === 'imagen' && <div className="card mt12" role="radiogroup" aria-label={t('consents.imageChoice')}>
        <SectionTitle icon="camera">{t('consents.imageChoice')}</SectionTitle>
        {[true, false].map((v) => <label key={String(v)} className="cradio">
          <input type="radio" name="allow" checked={answers.allow === v} onChange={() => set('allow', v)} />
          <span>{t(v ? 'consents.imageYesLong' : 'consents.imageNoLong')}</span></label>)}
      </div>}

      <div className="card mt12">
        <SectionTitle icon="user">{t('consents.whoSigns')}</SectionTitle>
        <label className="field"><span>{t('consents.relation')}</span>
          <select value={relation} onChange={(e) => setRelation(e.target.value)}>
            <option value="" disabled>{t('consents.choose')}</option>
            {['self', 'mother', 'father', 'guardian'].filter((r) => !(r === 'self' && minor)).map((r) => <option key={r} value={r}>{t('consents.relations.' + r)}</option>)}
          </select></label>
        <label className="field"><span>{t('consents.fullName')}</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
        {!familyDoc && <label className="field"><span>{t('consents.riderFullName')}</span>
          <input value={answers.riderFullName ?? ''} onChange={(e) => set('riderFullName', e.target.value)} autoComplete="off" placeholder={rider.name} /></label>}
        <div className="field"><span>{t('consents.idPhoto')}</span>
          {useKnown
            ? <p className="small"><Icon name="check" size={16} /> {t('consents.idKnown')} <button type="button" className="tlink" onClick={() => setNewId(true)}>{t('consents.idOther')}</button></p>
            : <><input type="file" accept="image/*" onChange={(e) => setIdFile(e.target.files?.[0] || null)} />
              <small className="muted">{t('consents.idHint')}</small></>}
        </div>
        <label className="cradio mt12"><input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} /><span>{t('consents.readAccept')}</span></label>
        <SignaturePad label={t('consents.signatureLabel')} onChange={setSignature} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="button" className="btn btn--primary btn--block mt12" disabled={busy} onClick={submit}>{t(busy ? 'consents.signing' : 'consents.signBtn')}</button>
        <p className="small muted mt8">{t('consents.legalNote')}</p>
      </div>
    </div>
  )
}

/** A signed document: the exact text signed, the answers, the signature and its record. Print = the family's copy. */
export function ConsentView({ admin = false }) {
  const { sigId } = useParams()
  const { t, fmtInstant } = useI18n()
  const s = useStore()
  const base = useBase()
  const zone = admin ? 'direccion' : 'familia'
  const sig = (s.consentSignatures || []).find((x) => x.id === sigId)
  const [idUrl, setIdUrl] = useState(null)
  if (!sig) return <Navigate to={`${base}/${zone}/firmas`} replace />
  const doc = docRow(s, sig.documentId, sig.version) || consentDocs(s).find((d) => d.id === sig.documentId)
  const text = docText(doc, sig.lang)
  const rider = byId(s.riders, sig.riderId)
  const who = sig.riderId ? t('consents.forRider', { name: rider?.name || '-' }) : t('consents.forFamilyName', { name: byId(s.families, sig.familyId)?.name || '' })
  const a = sig.answers || {}
  const showId = async () => { const r = await idPhotoUrl(sig.idPath); if (r.ok) setIdUrl(r.url) }
  const [making, setMaking] = useState(false)
  const download = async () => {
    setMaking(true)
    try {
      const when = fmtInstant(sig.signedAt, { dateStyle: 'long', timeStyle: 'short' })
      const answers = sig.documentId === 'ficha' ? [
        ...['bloodType', 'allergies', 'conditions', 'medication', 'notes', 'insurance'].map((k) => [t('consents.ficha.' + k), a[k] || '-']),
        ...['contact1', 'contact2'].filter((c) => a[c]?.name).map((c, i) => [t(i ? 'consents.ficha.contact2' : 'consents.ficha.contact1'), `${a[c].name}${a[c].relation ? ` (${a[c].relation})` : ''} · ${a[c].phone}`]),
      ] : []
      const riderFull = a.riderFullName || rider?.name || ''
      const familyName = byId(s.families, sig.familyId)?.name || ''
      const date = fmtInstant(sig.signedAt, { day: 'numeric', month: 'long', year: 'numeric' })
      const blob = await consentPdf({
        club: 'Hípico Riviera Maya', contact: { place: 'Paamul, Riviera Maya, Q. Roo', phone: CONTACT.phone, email: CONTACT.email, web: 'hipicorivieramaya.com' },
        title: text.title, body: text.body,
        facts: [
          sig.riderId ? [t('consents.pdf.rider'), riderFull] : [t('consents.pdf.family'), familyName],
          [t('consents.pdf.signedBy'), `${sig.signerName} (${t('consents.relations.' + sig.signerRelation)})`],
          [t('consents.pdf.date'), date],
          [t('consents.pdf.document'), `${t('consents.pdf.version', { n: sig.version })} · ${sig.lang === 'en' ? 'English' : 'Español'}`],
        ],
        recordTitle: t('consents.pdf.record'),
        pageLabel: (i, n) => t('consents.pdf.page', { i, n }),
        answersTitle: t('consents.ficha.title'), answers,
        choice: sig.documentId === 'imagen' ? t(a.allow ? 'consents.imageYesLong' : 'consents.imageNoLong') : '',
        signature: sig.signature, signer: `${sig.signerName} · ${t('consents.relations.' + sig.signerRelation)}`,
        record: [[t('consents.rec.date'), when], [t('consents.rec.method'), t('consents.rec.' + sig.method)], ...(sig.email ? [[t('consents.rec.email'), sig.email]] : []),
          ...(sig.ip ? [['IP', sig.ip]] : []), [t('consents.rec.version'), `${sig.documentId} v${sig.version} · ${sig.lang.toUpperCase()}`], [t('consents.rec.hash'), sig.textHash]],
        footer: `${text.title} · ${sig.riderId ? riderFull : familyName} · ${t('consents.pdf.signedOn', { date })}`,
      })
      const slug = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      await deliverPdf(blob, `firma-${sig.documentId}-${slug(rider?.name || byId(s.families, sig.familyId)?.name)}-${sig.signedAt.slice(0, 10)}.pdf`)
    } finally { setMaking(false) }
  }
  return (
    <div className="page consent-view">
      <Link to={`${base}/${zone}/firmas`} className="tlink noprint"><Icon name="arrowLeft" size={16} /> {t('consents.title')}</Link>
      <div className="consent-print">
        <p className="small muted">Hípico Riviera Maya</p>
        <h1 className="page__title">{text.title}</h1>
        <p className="small">{who}</p>
        <DocText body={text.body} />
        {sig.documentId === 'ficha' && <dl className="cdl">
          {['bloodType', 'allergies', 'conditions', 'medication', 'notes', 'insurance'].map((k) => <div key={k}><dt>{t('consents.ficha.' + k)}</dt><dd>{a[k] || '—'}</dd></div>)}
          {['contact1', 'contact2'].filter((c) => a[c]?.name).map((c, i) => <div key={c}><dt>{t(i ? 'consents.ficha.contact2' : 'consents.ficha.contact1')}</dt><dd>{a[c].name}{a[c].relation ? ` (${a[c].relation})` : ''} · {a[c].phone}</dd></div>)}
        </dl>}
        {sig.documentId === 'imagen' && <p><strong>{t(a.allow ? 'consents.imageYesLong' : 'consents.imageNoLong')}</strong></p>}
        <div className="csig">
          <img src={sig.signature} alt={t('consents.signatureOf', { name: sig.signerName })} />
          <p><strong>{sig.signerName}</strong> · {t('consents.relations.' + sig.signerRelation)}</p>
        </div>
        <dl className="cdl cdl--record">
          <div><dt>{t('consents.rec.date')}</dt><dd>{fmtInstant(sig.signedAt, { dateStyle: 'long', timeStyle: 'short' })}</dd></div>
          <div><dt>{t('consents.rec.method')}</dt><dd>{t('consents.rec.' + sig.method)}</dd></div>
          {sig.email && <div><dt>{t('consents.rec.email')}</dt><dd>{sig.email}</dd></div>}
          {sig.ip && <div><dt>IP</dt><dd>{sig.ip}</dd></div>}
          <div><dt>{t('consents.rec.version')}</dt><dd>{sig.documentId} v{sig.version} · {sig.lang.toUpperCase()}</dd></div>
          <div><dt>{t('consents.rec.hash')}</dt><dd className="break mono">{sig.textHash}</dd></div>
        </dl>
      </div>
      <div className="row gap-sm wrap mt12 noprint">
        <button type="button" className="btn btn--primary" disabled={making} onClick={download}><Icon name="download" size={18} /> {t(making ? 'consents.pdfMaking' : 'consents.print')}</button>
        {admin && sig.idPath && <button type="button" className="btn btn--outline" onClick={showId}><Icon name="user" size={18} /> {t('consents.seeId')}</button>}
      </div>
      {idUrl && <img className="cid noprint" src={idUrl} alt={t('consents.idPhoto')} />}
    </div>
  )
}
