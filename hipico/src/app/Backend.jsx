import { Directory } from '../components/TeamProfile.jsx'
import { createContext, useContext, useEffect, useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { activate, useStore } from '../data/store.js'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { Mark } from '../components/Logo.jsx'
import Login from './Login.jsx'
import LiveLogin from './LiveLogin.jsx'
import AppShell from './AppShell.jsx'
import FamilyHome from './family/Home.jsx'
import FamilyBook from './family/Book.jsx'
import FamilyPlan, { FamilyPaymentsPage } from './family/Plan.jsx'
import FamilyMore, { FamilySectionPage } from './family/More.jsx'
import AdminToday from './admin/Today.jsx'
import AdminPayments from './admin/Payments.jsx'
import AdminFamilies from './admin/Families.jsx'
import AdminReports from './admin/Reports.jsx'
import PersonProfile from './admin/PersonProfile.jsx'
import AdminSchedule from './admin/Schedule.jsx'
import AdminSummary from './admin/Summary.jsx'
import AdminPayroll from './admin/Payroll.jsx'
import AdminProfit from './admin/Profit.jsx'
import AdminModules from './admin/Modules.jsx'
import AdminMessages from './admin/Messages.jsx'
import HorseProfile from './admin/HorseProfile.jsx'
import { UpdateBar } from '../components/UpdateBar.jsx'
import FamilyShop from './family/Shop.jsx'
import AdminShop from './admin/Shop.jsx'
import { ConsentsPage, ConsentSign, ConsentView } from './Consents.jsx'
import AdminDocuments, { DocEditor } from './admin/Documents.jsx'

const BaseContext = createContext('/app')
/** '/app' (live, or demo when Supabase isn't set up) or '/demo'. */
export const useBase = () => useContext(BaseContext)

export function Splash({ text }) {
  return (
    <div className="splash">
      <Mark size={64} />
      {text && <p>{text}</p>}
    </div>
  )
}

function RequireRole({ role, children }) {
  const { session } = useStore()
  const base = useBase()
  if (!session) return <Navigate to={base} replace />
  if (session.role !== role) return <Navigate to={`${base}/${session.role === 'admin' ? 'direccion' : 'familia'}`} replace />
  return children
}

const TOUR = ['familia', 'familia/reservar', 'familia/plan']
const TOUR_MS = 4200

// The website's sticky phone opens /vista?control and picks the screen itself (one per statement).
const CONTROLLED = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('control')

/** The landing's phone preview: moves Inicio → Reservar → Mi plan on its own, scrolling each screen a little. */
function PreviewTour({ base }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    if (!CONTROLLED) return undefined
    const go = (e) => {
      if (e.origin !== window.location.origin || typeof e.data?.hipicoScreen !== 'string') return
      if (!TOUR.includes(e.data.hipicoScreen) && e.data.hipicoScreen !== 'familia/pagos') return
      navigate(`${base}/${e.data.hipicoScreen}`, { replace: true })
      window.scrollTo(0, 0)
    }
    window.addEventListener('message', go)
    window.parent?.postMessage({ hipicoReady: true }, window.location.origin)
    return () => window.removeEventListener('message', go)
  }, [base, navigate])
  useEffect(() => {
    if (CONTROLLED || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const i = TOUR.findIndex((p) => pathname === `${base}/${p}`)
    const scroll = setTimeout(() => window.scrollTo({ top: 240, behavior: 'smooth' }), 1400)
    const next = setTimeout(() => navigate(`${base}/${TOUR[(i + 1) % TOUR.length]}`, { replace: true }), TOUR_MS)
    return () => { clearTimeout(scroll); clearTimeout(next) }
  }, [pathname, base, navigate])
  return null
}

/** Mounts the app for one data source (demo, live or the landing preview) under a base path. */
export default function Backend({ mode, base }) {
  const s = useStore()
  const { t } = useI18n()
  useLayoutEffect(() => { activate(mode) }, [mode])

  if (s.mode !== mode || s.status === 'loading' || s.status === 'idle') return <Splash text={t('live.loading')} />

  return (
    <BaseContext.Provider value={base}>
      <Routes>
        <Route index element={mode === 'live' ? <LiveLogin /> : mode === 'preview' ? <Navigate to="familia" replace /> : <Login />} />
        <Route path="familia" element={<RequireRole role="family"><AppShell role="family" /></RequireRole>}>
          <Route index element={<FamilyHome />} />
          <Route path="reservar" element={<FamilyBook />} />
          <Route path="plan" element={<FamilyPlan />} />
          <Route path="mas" element={<FamilyMore />} />
          <Route path="caballo" element={<FamilySectionPage section="caballo" />} />
          <Route path="pagos" element={<FamilyPaymentsPage />} />
          <Route path="eventos" element={<FamilySectionPage section="eventos" />} />
          <Route path="perfil" element={<FamilySectionPage section="perfil" />} />
          <Route path="instalar" element={<FamilySectionPage section="instalar" />} />
          <Route path="ajustes" element={<FamilySectionPage section="ajustes" />} />
          <Route path="equipo" element={<Directory />} />
          <Route path="tienda" element={<FamilyShop />} />
          <Route path="firmas" element={<ConsentsPage />} />
          <Route path="firmas/ver/:sigId" element={<ConsentView />} />
          <Route path="firmas/:riderId/:docId" element={<ConsentSign />} />
        </Route>
        <Route path="direccion" element={<RequireRole role="admin"><AppShell role="admin" /></RequireRole>}>
          <Route index element={<AdminSummary />} />
          <Route path="hoy" element={<AdminToday />} />
          <Route path="nomina" element={<AdminPayroll />} />
          <Route path="rentabilidad" element={<AdminProfit />} />
          <Route path="ajustes" element={<AdminModules />} />
          <Route path="caballos/:id" element={<HorseProfile />} />
          <Route path="equipo/:id" element={<PersonProfile />} />
          <Route path="caballos" element={<AdminSchedule horses />} />
          <Route path="equipo" element={<AdminSchedule team />} />
          <Route path="horario" element={<AdminSchedule />} />
          <Route path="cobros" element={<AdminPayments />} />
          <Route path="familias" element={<AdminFamilies />} />
          <Route path="reportes" element={<AdminReports />} />
          <Route path="mensajes" element={<AdminMessages />} />
          <Route path="tienda" element={<AdminShop />} />
          <Route path="documentos" element={<AdminDocuments />} />
          <Route path="documentos/:docId" element={<DocEditor />} />
          <Route path="firmas" element={<ConsentsPage admin />} />
          <Route path="firmas/ver/:sigId" element={<ConsentView admin />} />
          <Route path="firmas/:riderId/:docId" element={<ConsentSign admin />} />
        </Route>
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
      {mode === 'preview' && <PreviewTour base={base} />}
      <UpdateBar />
    </BaseContext.Provider>
  )
}
