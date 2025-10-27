import { useI18n } from '../context/I18nContext'

export default function Checkout() {
  const { t } = useI18n()
  return (
    <section>
      <h1 className="text-2xl font-bold mb-4">{t('checkout_title')}</h1>
      <p className="text-neutral-600 dark:text-neutral-300">{t('checkout_coming_soon')}</p>
    </section>
  )
}