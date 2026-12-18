import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { marked } from 'marked'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { routeFor } from '../routes.js'
import { CATEGORIES, LIVE_POSTS, POSTS, postPath } from './posts.js'
import { BreedChart } from './BreedChart.jsx'

// STEP-89 Aprende. Bodies are markdown in content/aprende; [[chart:razas]] on its own line places the breed chart.
const BODIES = import.meta.glob('../../../content/aprende/*.md', { query: '?raw', import: 'default', eager: true })
const body = (file) => BODIES[`../../../content/aprende/${file}`] || ''
const CHARTS = { razas: BreedChart }

function PostCard({ post, lang, heading: H = 'h2' }) {
  const { t } = useI18n()
  const m = post[lang]
  return (
    <Link className="lcard" to={postPath(post, lang)}>
      <span className="lcard__ph"><img src={post.photo.src} width={post.photo.w} height={post.photo.h} loading="lazy"
        alt={t('site.alt.' + post.photo.alt)} style={{ objectPosition: post.photo.position || '50% 50%' }} /></span>
      <span className="lcard__body">
        <span className="spill">{CATEGORIES[post.category][lang]}</span>
        <H className="lcard__title">{m.title}</H>
        <span className="lcard__lead">{m.lead}</span>
        <span className="lcard__go">{t('learn.read')} <span aria-hidden="true">→</span></span>
      </span>
    </Link>
  )
}

export function LearnIndex() {
  const { t, lang } = useI18n()
  const [cat, setCat] = useState('all')
  const cats = Object.keys(CATEGORIES).filter((c) => LIVE_POSTS.some((p) => p.category === c))
  const shown = LIVE_POSTS.filter((p) => cat === 'all' || p.category === cat)
  return (
    <section className="scontainer learn" aria-label={t('learn.listLabel')}>
      <div className="learn__filters" role="group" aria-label={t('learn.filter')}>
        {['all', ...cats].map((c) => (
          <button key={c} type="button" className={`learn__filter ${cat === c ? 'is-on' : ''}`} aria-pressed={cat === c} onClick={() => setCat(c)}>
            {c === 'all' ? t('learn.all') : CATEGORIES[c][lang]}
          </button>
        ))}
      </div>
      <div className="learn__grid">
        {shown.map((p) => <PostCard key={p.id} post={p} lang={lang} />)}
      </div>
    </section>
  )
}

export function LearnPost() {
  const { t, lang, fmtDate } = useI18n()
  const { pathname } = useLocation()
  const post = POSTS.find((p) => p.id === routeFor(pathname)?.page.post)
  const parts = useMemo(() => {
    if (!post) return []
    return marked.parse(body(post[lang].file)).split(/<p>\[\[chart:(\w+)\]\]<\/p>/)
  }, [post, lang])
  if (!post) return null
  const more = LIVE_POSTS.filter((p) => p.id !== post.id).slice(0, 3)
  return (
    <article className="scontainer lpost">
      <figure className="lpost__photo">
        <img src={post.photo.src} width={post.photo.w} height={post.photo.h} fetchPriority="high"
          alt={t('site.alt.' + post.photo.alt)} style={{ objectPosition: post.photo.position || '50% 50%' }} />
      </figure>
      <div className="lpost__body">
        {parts.map((part, i) => {
          if (i % 2 === 0) return <div key={i} className="prose" dangerouslySetInnerHTML={{ __html: part }} />
          const Chart = CHARTS[part]
          return Chart ? <Chart key={i} /> : null
        })}
        <footer className="lpost__foot">
          <h2>{t('learn.sources')}</h2>
          <ol className="lpost__sources">
            {post.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>)}
          </ol>
          <p className="lpost__meta">
            {t('learn.updated', { date: fmtDate(post.date, { day: 'numeric', month: 'long', year: 'numeric' }) })}
            {post.reviewedBy && <> · {t('learn.reviewed', { name: post.reviewedBy })}</>}
          </p>
        </footer>
      </div>
      {more.length > 0 && (
        <section className="lpost__more" aria-labelledby="lpost-more">
          <h2 id="lpost-more">{t('learn.more')}</h2>
          <div className="learn__grid">{more.map((p) => <PostCard key={p.id} post={p} lang={lang} heading="h3" />)}</div>
        </section>
      )}
    </article>
  )
}
