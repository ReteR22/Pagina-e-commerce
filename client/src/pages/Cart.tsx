import { useCart } from '../hooks/useCart'
import { useI18n } from '../context/I18nContext'

export default function Cart() {
  const { items, total, removeItem, clear } = useCart()
  const { t } = useI18n()
  return (
    <section>
      <h1 className="text-2xl font-bold mb-4">{t('cart_title')}</h1>
      {items.length === 0 ? (
        <div className="text-neutral-600 dark:text-neutral-300">{t('cart_empty')}</div>
      ) : (
        <div className="space-y-3">
          {items.map(({ product, quantity }) => (
            <div key={product.id} className="card p-4 flex items-center justify-between">
              <div>
                <div className="font-medium">{product.title}</div>
                <div className="text-sm text-neutral-600 dark:text-neutral-300">x{quantity}</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="font-semibold">${(product.price * quantity).toFixed(2)}</div>
                <button className="btn" onClick={() => removeItem(product.id)}>{t('cart_remove')}</button>
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between">
            <div className="text-lg font-semibold">{t('cart_total')}: ${total.toFixed(2)}</div>
            <div className="flex gap-2">
              <button className="btn" onClick={clear}>{t('cart_clear')}</button>
              <a className="btn btn-primary" href="/checkout">{t('cart_go_checkout')}</a>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}