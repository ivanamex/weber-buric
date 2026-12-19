import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import SiteLayout from './site/SiteLayout.jsx'
import OnePage, { VisitPage } from './site/OnePage.jsx'
import { LearnIndex, LearnPost } from './site/learn/Learn.jsx'
import PayResult from './site/PayResult.jsx'
import PrivacyPage from './site/measure/PrivacyPage.jsx'
import { publicRoutes, pages } from './site/routes.js'
import { useI18n } from './i18n/I18nProvider.jsx'
import { lazyRetry } from './lib/update.js'
import { ScreenBoundary } from './components/ScreenError.jsx'

// The website loads on its own; the app's code comes only when /app, /demo, /vista or /descargar opens.
const LIVE_CONFIGURED = Boolean(__SUPABASE_URL__ && __SUPABASE_KEY__)
const Landing = lazy(lazyRetry(() => import('./pages/Landing.jsx')))
const Backend = lazy(lazyRetry(() => import('./app/Backend.jsx')))
const ShopPage = lazy(lazyRetry(() => import('./site/shop/ShopPage.jsx')))

/** The download page (the QR and the posters open it) keeps its own title. */
function DownloadPage() {
  const { t } = useI18n()
  useEffect(() => { document.title = t('site.meta.download') }, [t])
  return <Landing />
}

function NotFound() {
  const { t, lang } = useI18n()
  return <main className="site missing-page">
    <h1>{t('site.notFound')}</h1>
    {pages.map(page => <a className="sbtn sbtn--deep" key={page.key} href={page[lang].path}>{page[lang].label}</a>)}
  </main>
}

export default function App({ shop = ShopPage }) {
  return (
    <ScreenBoundary>
    <Suspense fallback={<div className="route-wait" />}>
      <Routes>
        {publicRoutes.map(({ path, lang, page }) => {
          const View = page.key === 'home' ? OnePage : page.key === 'shop' ? shop : page.key === 'visit' ? VisitPage : page.key === 'learn' ? LearnIndex : page.key === 'privacy' ? PrivacyPage : page.post ? LearnPost : page.component
          return <Route key={path} path={path} element={<SiteLayout lang={lang} />}>
            <Route index element={<View />} />
          </Route>
        })}
        <Route element={<SiteLayout lang="es" />}><Route path="/pago/:estado" element={<PayResult />} /></Route>
        <Route element={<SiteLayout lang="en" />}><Route path="/en/payment/:estado" element={<PayResult />} /></Route>
        <Route path="/descargar" element={<DownloadPage />} />
        <Route path="/admin" element={<Navigate to="/app/direccion" replace />} />
        <Route path="/app/*" element={<Backend mode={LIVE_CONFIGURED ? 'live' : 'demo'} base="/app" />} />
        <Route path="/demo/*" element={<Backend mode="demo" base="/demo" />} />
        <Route path="/vista/*" element={<Backend mode="preview" base="/vista" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
    </ScreenBoundary>
  )
}
