import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../lib/api'
import type { Product } from '../types'
import { useCart } from '../hooks/useCart'
import { useI18n } from '../context/I18nContext'

export default function ProductDetail() {
  const { id } = useParams()
  const [product, setProduct] = useState<Product | null>(null)
  const { addItem } = useCart()
  const { t } = useI18n()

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
    if (!id) return
    api.get(`/api/products/${id}`)
      .then(r => {
        const p = r.data
        const normalized = {
          ...p,
          images: Array.isArray(p.images) ? p.images : safeParseImages(p.images),
        }
        setProduct(normalized)
      })
      .catch(() => setProduct(null))
  }, [id])

  if (!product) return <div>{t('product_not_found')}</div>

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {product.images && product.images[0] ? (
        <img
          src={product.images[0]}
          alt={product.title}
          className="aspect-square rounded-xl object-cover"
        />
      ) : (
        <div className="aspect-square rounded-xl bg-secondary-100 dark:bg-neutral-800" />
      )}
      <div>
        <h1 className="text-2xl font-bold mb-2">{product.title}</h1>
        <div className="text-neutral-600 dark:text-neutral-300 mb-3">{product.description}</div>
        <div className="text-2xl text-primary-600 font-semibold mb-4">${product.price.toFixed(2)}</div>
        <button className="btn btn-primary" onClick={() => addItem(product)}>{t('add_to_cart')}</button>
      </div>
    </div>
  )
}