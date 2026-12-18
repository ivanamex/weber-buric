import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { Segmented } from '../../components/ui.jsx'
import HorsesView from './Horses.jsx'
import ClassesView from './ClassesView.jsx'
import Team from './Team.jsx'

export default function AdminSchedule({ team, horses }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  if (params.get('vista') === 'instructores') return <Navigate to="../equipo" replace />
  const view = team ? 'team' : horses || params.get('vista') === 'caballos' ? 'horses' : 'classes'
  const setView = (v) => navigate(v === 'team' ? '../equipo' : v === 'horses' ? '../caballos' : '../horario', { replace: true })
  return (
    <div className="page">
      <h1 className="page__title">{t(team ? 'team.heading' : horses ? 'schedule.horses' : 'schedule.title')}</h1>
      <Segmented value={view} onChange={setView} options={[
        { value: 'classes', label: t('schedule.classes') },
        { value: 'team', label: t('team.heading') },
        { value: 'horses', label: t('schedule.horses') },
      ]} />
      {view === 'classes' && <ClassesView />}
      {view === 'team' && <Team />}
      {view === 'horses' && <HorsesView />}
    </div>
  )
}
