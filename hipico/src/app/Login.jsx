import { useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { login, logout, resetDemo, useStore } from '../data/store.js'
import { Mark } from '../components/Logo.jsx'
import { useBase } from './Backend.jsx'
import { LangToggle } from '../components/LangToggle.jsx'
import { Icon } from '../components/Icon.jsx'
import { useToast } from '../components/Toast.jsx'

export default function Login() {
  const { t } = useI18n()
  const { session } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const base = useBase()
  const [params, setParams] = useSearchParams()

  // The picker always shows, even with a role open in the demo: arriving here leaves it.
  // /demo?reset=1 also puts the sample data back.
  useEffect(() => {
    if (params.get('reset') === '1') {
      resetDemo({ wipe: true }).then(() => toast(t('toasts.demoReset'), 'info'))
      setParams({}, { replace: true })
    } else if (session) {
      logout()
    }
  }, []) // runs once, on arrival

  const enter = async (role) => {
    const res = await login(role)
    if (!res.ok) return toast(t(`errors.${res.code}`), 'error')
    toast(t(role === 'admin' ? 'login.welcomeAdmin' : 'login.welcomeFamily'))
    navigate(`${base}/${role === 'admin' ? 'direccion' : 'familia'}`)
  }

  return (
    <div className="login">
      <div className="login__top">
        <Link reloadDocument to="/" className="login__back"><Icon name="chevronLeft" size={18} /> {t('login.back')}</Link>
        <LangToggle />
      </div>
      <div className="login__body">
        <Mark size={64} />
        <h1>Hípico Riviera Maya</h1>
        <p>{t('login.subtitle')}</p>
        <div className="login__buttons">
          <button type="button" className="login__btn" onClick={() => enter('family')}>
            <span className="login__btnIcon"><Icon name="family" size={26} /></span>
            <span><strong>{t('login.family')}</strong><small>{t('login.familyHint')}</small></span>
            <Icon name="chevronRight" size={20} />
          </button>
          <button type="button" className="login__btn login__btn--accent" onClick={() => enter('admin')}>
            <span className="login__btnIcon"><Icon name="helmet" size={26} /></span>
            <span><strong>{t('login.admin')}</strong><small>{t('login.adminHint')}</small></span>
            <Icon name="chevronRight" size={20} />
          </button>
        </div>
        <p className="login__note"><Icon name="info" size={16} /> {t('login.demoNote')}</p>
      </div>
    </div>
  )
}
