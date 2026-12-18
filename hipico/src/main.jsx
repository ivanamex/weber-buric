import { setSnapshot } from './site/snapshot.js'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/archivo/standard.css'
import '@fontsource-variable/hanken-grotesk/wght.css'
import './styles.css'
import './site/shop/shop.css'
import { I18nProvider } from './i18n/I18nProvider.jsx'
import { ToastProvider } from './components/Toast.jsx'

// A real mouse or touchpad moved: some touch laptops report no hover device, so this, not a media query, shows mouse-only bits.
if (typeof window !== 'undefined') {
  const onMove = (e) => { if (e.pointerType === 'mouse') { document.documentElement.classList.add('has-mouse'); window.removeEventListener('pointermove', onMove) } }
  window.addEventListener('pointermove', onMove, { passive: true })
}
import App from './App.jsx'
import { captureInstallPrompt } from './lib/install.js'
import { BUILD_ID, startUpdates, watchChunkErrors } from './lib/update.js'

captureInstallPrompt()
watchChunkErrors()
startUpdates()
document.documentElement.dataset.build = BUILD_ID

const root = document.getElementById('root')
const snapshot = document.getElementById('public-data')
if (snapshot) setSnapshot(JSON.parse(snapshot.textContent))
const app = (
  <StrictMode>
    <BrowserRouter>
      <I18nProvider initialLang={root.hasChildNodes() ? document.documentElement.lang.split('-')[0] : undefined}>
        <ToastProvider>
          <App />
        </ToastProvider>
      </I18nProvider>
    </BrowserRouter>
  </StrictMode>
)

if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
