import { Link, NavLink, useNavigate } from 'react-router-dom'
import ThemeToggle from './ThemeToggle'
import { useI18n } from '../context/I18nContext'
import { useAuth } from '../hooks/useAuth'
import { useSettingsContext } from '../context/SettingsContext'

export default function Navbar() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { settings } = useSettingsContext()
  const { t, lang, setLang } = useI18n()
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-md ${isActive ? 'bg-secondary-200 dark:bg-neutral-800' : 'hover:bg-secondary-100 dark:hover:bg-neutral-800'}`

  return (
    <header className="border-b border-neutral-200 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/70 backdrop-blur">
      <div className="container-page flex items-center justify-between py-3">
        <Link to="/" className="font-bold text-xl" style={{ color: 'var(--brand-color)' }}>
          {settings?.logoUrl ? (
            <img src={settings.logoUrl} alt="Logo" className="h-8" />
          ) : (
            t('brand_name', 'Bianco Bebés')
          )}
        </Link>
        <nav className="flex items-center gap-2">
          <NavLink to="/" className={linkClass}>{t('nav_home')}</NavLink>
          <NavLink to="/products" className={linkClass}>{t('nav_products')}</NavLink>
          <NavLink to="/cart" className={linkClass}>{t('nav_cart')}</NavLink>
          <NavLink to="/checkout" className={linkClass}>{t('nav_checkout')}</NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={linkClass}>{t('nav_admin')}</NavLink>
          )}
          <NavLink to="/contact" className={linkClass}>{t('nav_contact')}</NavLink>
          {user ? (
            <>
              <span className="px-2 text-sm text-neutral-700 dark:text-neutral-300">{user.name}</span>
              <button
                className="px-3 py-2 rounded-md hover:bg-secondary-100 dark:hover:bg-neutral-800"
                onClick={() => { logout(); navigate('/'); }}
              >
                {t('nav_logout')}
              </button>
            </>
          ) : (
            <NavLink to="/login" className={linkClass}>{t('nav_login')}</NavLink>
          )}
          <button
            type="button"
            className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700"
            onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
            aria-label={t('lang_toggle')}
            data-testid="lang-toggle"
            title={t('lang_toggle')}
          >{lang.toUpperCase()}</button>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}