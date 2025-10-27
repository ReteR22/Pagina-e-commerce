import { useTheme } from '../hooks/useTheme'
import { useI18n } from '../context/I18nContext'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const { t } = useI18n()
  return (
    <button
      aria-label={t('theme_toggle')}
      className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700"
      onClick={toggleTheme}
    >
      {theme === 'dark' ? '🌙' : '☀️'}
    </button>
  )
}