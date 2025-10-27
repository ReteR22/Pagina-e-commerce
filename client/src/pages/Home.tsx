import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../lib/api'
import type { Product } from '../types'
import { useI18n } from '../context/I18nContext'

export default function Home() {
  const { t } = useI18n()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  function safeParseImages(value: any): string[] {
    if (Array.isArray(value)) return value
    if (typeof value === 'string') {
      try {
        const arr = JSON.parse(value)
        return Array.isArray(arr) ? arr : []
      } catch {
        return []
      }
    }
    return []
  }

  useEffect(() => {
    setLoading(true)
    api.get('/api/products?limit=4')
      .then(r => {
        const normalized = (r.data || []).map((p: any) => ({
          ...p,
          images: Array.isArray(p.images) ? p.images : safeParseImages(p.images),
        }))
        setProducts(normalized)
        setError(null)
      })
      .catch(() => {
        setProducts([])
        setError(t('home_featured_error'))
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <section>
      <div className="text-center py-12">
        <h1 className="text-3xl font-bold mb-2 text-primary-600">{t('home_headline')}</h1>
        <p className="text-neutral-600 dark:text-neutral-300">{t('home_subheadline')}</p>
        <div className="mt-6">
          <Link to="/products" className="btn btn-primary">{t('home_cta')}</Link>
        </div>
      </div>

      <h2 className="text-xl font-semibold mb-4">{t('home_featured')}</h2>
      {loading && <div className="text-center py-10">{t('home_featured_loading')}</div>}
      {error && <div className="text-center py-10 text-red-500">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {products.map(p => (
          <Link to={`/product/${p.id}`} key={p.id} className="card p-4">
            {p.images && p.images[0] ? (
              <img
                src={p.images[0]}
                alt={p.title}
                className="aspect-square w-full object-cover rounded-lg mb-3"
                loading="lazy"
              />
            ) : (
              <div className="aspect-square w-full bg-secondary-100 dark:bg-neutral-800 rounded-lg mb-3" />
            )}
            <div className="font-medium">{p.title}</div>
            <div className="text-primary-600 font-semibold">${p.price.toFixed(2)}</div>
          </Link>
        ))}
      </div>
    </section>
  )
}