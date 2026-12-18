import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { I18nProvider } from './i18n/I18nProvider.jsx'
import { ToastProvider } from './components/Toast.jsx'
import App from './App.jsx'
import ShopPage from './site/shop/ShopPage.jsx'
import { loadSiteData } from './site/siteData.js'
import { loadShop, fetchFre } from './site/shop/shopApi.js'
import { setSnapshot } from './site/snapshot.js'
export { stockNum, unitPrice, shopPhoto } from './data/shop.js'

export const source = __SUPABASE_URL__ && __SUPABASE_KEY__ ? __SUPABASE_URL__ : 'demo'

export async function publicData() {
  const [site, shop, fre] = await Promise.all([loadSiteData(), loadShop(), fetchFre({ offset: 0, limit: 24 })])
  if (!site.horses || shop.failed || fre.failed) throw new Error('Public data unavailable')
  const { bank, ...directory } = site
  return { site: directory, shop, fre }
}

export function render(path, lang, data) {
  setSnapshot(data)
  return renderToString(<StrictMode>
    <StaticRouter location={path}>
      <I18nProvider initialLang={lang}>
        <ToastProvider><App shop={ShopPage} /></ToastProvider>
      </I18nProvider>
    </StaticRouter>
  </StrictMode>, { onError(error) { throw error } })
}
