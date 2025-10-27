import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Chip from '../components/Chip'
import api from '../lib/api'
import type { Product, Category } from '../types'
import { useI18n } from '../context/I18nContext'

export default function Products() {
  const { t } = useI18n()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(9)
  const [total, setTotal] = useState(0)
  const [categories, setCategories] = useState<Category[]>([])
  const [catLoading, setCatLoading] = useState(true)
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | ''>('')
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  function sortLabel(s: 'newest' | 'price_asc' | 'price_desc') {
    if (s === 'price_asc') return t('sort_price_asc')
    if (s === 'price_desc') return t('sort_price_desc')
    return t('sort_newest')
  }

  function updateUrlWithFilters() {
    const params = new URLSearchParams()
    if (search) params.set('q', search)
    if (selectedCategoryId !== '') params.set('categoryId', String(selectedCategoryId))
    if (sort !== 'newest') params.set('sort', sort)
    if (minPrice) params.set('minPrice', minPrice)
    if (maxPrice) params.set('maxPrice', maxPrice)
    if (page !== 1) params.set('page', String(page))
    if (pageSize) params.set('pageSize', String(pageSize))
    const newUrl = `${window.location.pathname}?${params.toString()}`
    window.history.replaceState({}, '', newUrl)
  }

  function clearFilters() {
    setSearch('')
    setSelectedCategoryId('')
    setSort('newest')
    setMinPrice('')
    setMaxPrice('')
    setPage(1)
    loadProducts()
  }

  useEffect(() => {
    // Inicializar filtros desde la URL si existen
    try {
      const params = new URLSearchParams(window.location.search)
      const q = params.get('q')
      const cat = params.get('categoryId')
      const s = params.get('sort') as 'newest' | 'price_asc' | 'price_desc' | null
      const min = params.get('minPrice')
      const max = params.get('maxPrice')
      const p = params.get('page')
      const ps = params.get('pageSize')
      if (q) setSearch(q)
      if (cat) setSelectedCategoryId(Number(cat))
      if (s && (s === 'newest' || s === 'price_asc' || s === 'price_desc')) setSort(s)
      if (min) setMinPrice(min)
      if (max) setMaxPrice(max)
      if (p) setPage(Math.max(1, Number(p)))
      if (ps) setPageSize(Math.max(1, Number(ps)))
      // tras aplicar estados, cargar resultados sincronizados
      setTimeout(() => {
        loadProducts()
      }, 0)
    } catch {
      // fallback al flujo normal
      loadProducts()
    }
    loadCategories()
  }, [])

  async function loadProducts() {
    setLoading(true)
    try {
      updateUrlWithFilters()
      const res = await api.get('/api/products', { params: { q: search || undefined, take: pageSize, skip: (page - 1) * pageSize, categoryId: selectedCategoryId || undefined, sort, minPrice: minPrice !== '' ? Number(minPrice) : undefined, maxPrice: maxPrice !== '' ? Number(maxPrice) : undefined } })
      const data = res.data
      const totalCount = Number(res.headers['x-total-count'] || 0)
      const normalized = (data || []).map((p: any) => ({
        ...p,
        images: Array.isArray(p.images) ? p.images : safeParseImages(p.images),
      }))
      setProducts(normalized)
      setTotal(totalCount)
      setError(null)
    } catch (err) {
      console.error(err)
      setProducts([])
      setError(t('products_error_load'))
    } finally {
      setLoading(false)
    }
  }

  async function loadCategories() {
    setCatLoading(true)
    try {
      const res = await api.get('/api/categories')
      setCategories(res.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setCatLoading(false)
    }
  }

  function safeParseImages(val: unknown): string[] {
    try {
      if (typeof val === 'string') return JSON.parse(val)
      return []
    } catch {
      return []
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">{t('products_title')}</h1>
        <div className="flex items-center gap-2">
          <input
            className="p-2 rounded border"
            placeholder={t('search_placeholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <input
            className="p-2 rounded border w-24"
            placeholder={t('min_price_placeholder')}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value.replace(/[^0-9.]/g, ''))}
          />
          <input
            className="p-2 rounded border w-24"
            placeholder={t('max_price_placeholder')}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value.replace(/[^0-9.]/g, ''))}
          />
          <select
            className="p-2 rounded border"
            value={selectedCategoryId === '' ? '' : String(selectedCategoryId)}
            onChange={(e) => {
              const val = e.target.value
              setSelectedCategoryId(val === '' ? '' : Number(val))
              setPage(1)
            }}
          >
            <option value="">{t('categories_all')}</option>
            {catLoading ? (
              <option disabled>{t('loading')}</option>
            ) : (
              categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))
            )}
          </select>
          <select
            className="p-2 rounded border"
            value={sort}
            onChange={(e) => { setSort(e.target.value as any); setPage(1) }}
          >
            <option value="newest">{t('sort_newest')}</option>
            <option value="price_asc">{t('sort_price_asc')}</option>
            <option value="price_desc">{t('sort_price_desc')}</option>
          </select>
          <select className="p-2 rounded border" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}>
            <option value={6}>6</option>
            <option value={9}>9</option>
            <option value={12}>12</option>
          </select>
          <button className="btn" onClick={() => { setPage(1); loadProducts() }} disabled={loading}>{loading ? t('searching') : t('search')}</button>
          <button className="btn" onClick={clearFilters} disabled={loading}>{t('clear')}</button>
        </div>
      </div>
      {(search || selectedCategoryId !== '' || sort !== 'newest' || minPrice || maxPrice) && (
        <div className="mb-4 flex flex-wrap gap-2">
          {search && (
            <button
              className="px-2 py-0.5 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              onClick={() => { setSearch(''); setPage(1); loadProducts() }}
            >
              {t('search')}: {search} ✕
            </button>
          )}
          {selectedCategoryId !== '' && (
            <button
              className="px-2 py-0.5 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              onClick={() => { setSelectedCategoryId(''); setPage(1); loadProducts() }}
            >
              {t('category')}: {categories.find(c => c.id === selectedCategoryId)?.name ?? selectedCategoryId} ✕
            </button>
          )}
          {sort !== 'newest' && (
            <button
              className="px-2 py-0.5 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              onClick={() => { setSort('newest'); setPage(1); loadProducts() }}
            >
              {t('order')}: {sortLabel(sort)} ✕
            </button>
          )}
          {minPrice && (
            <button
              className="px-2 py-0.5 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              onClick={() => { setMinPrice(''); setPage(1); loadProducts() }}
            >
              {t('min_price_placeholder')} {minPrice} ✕
            </button>
          )}
          {maxPrice && (
            <button
              className="px-2 py-0.5 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              onClick={() => { setMaxPrice(''); setPage(1); loadProducts() }}
            >
              {t('max_price_placeholder')} {maxPrice} ✕
            </button>
          )}
        </div>
      )}
      
      {loading && (
        <div className="text-neutral-600 dark:text-neutral-300">{t('products_loading')}</div>
      )}
      {error && (
        <div className="text-red-600 dark:text-red-400 mb-3">{error}</div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
            <div className="text-brand font-semibold">${p.price.toFixed(2)}</div>
            {p.categories?.length ? (
              <div className="mt-2 flex flex-wrap gap-1">
                {p.categories.map((c) => (
                  <Chip key={c.id} label={c.name} variant="tag" />
                ))}
              </div>
            ) : null}
          </Link>
        ))}
      </div>
      <div className="flex items-center justify-between pt-3">
        <div className="text-sm text-neutral-600 dark:text-neutral-300">{t('pagination_total')} {total}</div>
        <div className="flex items-center gap-2">
          <button className="btn" disabled={page <= 1} onClick={() => { setPage(p => Math.max(1, p - 1)); loadProducts() }}>{t('pagination_prev')}</button>
          <span className="text-sm">{t('pagination_page')} {page}</span>
          <button className="btn" disabled={(page * pageSize) >= total} onClick={() => { setPage(p => p + 1); loadProducts() }}>{t('pagination_next')}</button>
        </div>
      </div>
    </section>
  )
}