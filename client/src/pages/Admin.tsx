import { useEffect, useState, useMemo } from 'react'
import { Formik, Form, Field, ErrorMessage } from 'formik'
import Chip from '../components/Chip'
import Modal from '../components/Modal'
import * as Yup from 'yup'
import api from '../lib/api'
import toast from 'react-hot-toast'
import type { Product, Category } from '../types'
import { useI18n } from '../context/I18nContext'

type NewProduct = {
  title: string
  description: string
  price: number
  stock: number
  imagesInput: string
}

type SettingsForm = {
  primaryColor: string
  secondaryColor: string
  logoUrl: string
  darkModeDefault: boolean
  enabledSections: Record<string, boolean>
}

// productSchema se define dentro del componente para usar i18n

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

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export default function Admin() {
  const { t, lang } = useI18n()
  const productSchema = useMemo(() => {
    return Yup.object({
      title: Yup.string().required(t('yup_required')),
      description: Yup.string(),
      price: Yup.number().min(0, t('yup_non_negative')).required(t('yup_required')),
      stock: Yup.number().min(0, t('yup_non_negative')).required(t('yup_required')),
      imagesInput: Yup.string(),
    })
  }, [lang, t])
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [catLoading, setCatLoading] = useState(true)
  const [form, setForm] = useState<NewProduct>({ title: '', description: '', price: 0, stock: 0, imagesInput: '' })
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | ''>('')
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest')
  const [newImageUrl, setNewImageUrl] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [catForm, setCatForm] = useState<{ name: string; slug: string }>({ name: '', slug: '' })
  const [saving, setSaving] = useState(false)
  const [catSaving, setCatSaving] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [catEditingId, setCatEditingId] = useState<number | null>(null)
  const [settings, setSettings] = useState<SettingsForm>({
    primaryColor: '#0ea5e9',
    secondaryColor: '#f1f5f9',
    logoUrl: '',
    darkModeDefault: false,
    enabledSections: { home: true, products: true, contact: true },
  })
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [imageError, setImageError] = useState('')
  const [serverImagesOpen, setServerImagesOpen] = useState(false)
  const [serverImagesLoading, setServerImagesLoading] = useState(false)
  const [serverImagesError, setServerImagesError] = useState('')
  const [serverImages, setServerImages] = useState<Array<{ filename: string; url: string; thumbUrl?: string; size: number; createdAt: number }>>([])
  const [serverImagesPage, setServerImagesPage] = useState(1)
  const [serverImagesPageSize, setServerImagesPageSize] = useState(12)
  const [serverImagesTotal, setServerImagesTotal] = useState(0)
  const [serverImagesQuery, setServerImagesQuery] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewZoom, setPreviewZoom] = useState(1)
  const [previewItems, setPreviewItems] = useState<string[]>([])
  const [previewIndex, setPreviewIndex] = useState(0)
  const [previewDim, setPreviewDim] = useState<{ w: number; h: number } | null>(null)
  const [modalBusy, setModalBusy] = useState(false)
  const [gridBusyUrls, setGridBusyUrls] = useState<string[]>([])
  const [showModalHelp, setShowModalHelp] = useState(false)
  const [settingsLoading, setSettingsLoading] = useState(true)
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [liveMessage, setLiveMessage] = useState('')

  useEffect(() => {
    if (!previewUrl) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPreviewUrl(null)
        return
      }
      if (e.key === 'ArrowRight' && previewIndex < previewItems.length - 1) {
        const next = previewIndex + 1
        setPreviewIndex(next)
        setPreviewUrl(previewItems[next])
        e.preventDefault()
      }
      if (e.key === 'ArrowLeft' && previewIndex > 0) {
        const prev = previewIndex - 1
        setPreviewIndex(prev)
        setPreviewUrl(previewItems[prev])
        e.preventDefault()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [previewUrl, previewItems, previewIndex])

  useEffect(() => {
    // Resetear dimensiones al cambiar la imagen en previsualización
    setPreviewDim(null)
  }, [previewUrl])

  function updateUrlWithFilters() {
    const params = new URLSearchParams()
    if (search) params.set('q', search)
    if (selectedCategoryId !== '') params.set('categoryId', String(selectedCategoryId))
    if (sort !== 'newest') params.set('sort', sort)
    if (minPrice) params.set('minPrice', String(minPrice))
    if (maxPrice) params.set('maxPrice', String(maxPrice))
    if (page !== 1) params.set('page', String(page))
    if (pageSize) params.set('pageSize', String(pageSize))
    const newUrl = `${window.location.pathname}?${params.toString()}`
    window.history.replaceState({}, '', newUrl)
  }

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
    } catch (err) {
      console.error(err)
      toast.error(t('products_error_load'))
    } finally {
      setLoading(false)
    }
  }

  function sortLabel(s: 'newest' | 'price_asc' | 'price_desc') {
    if (s === 'price_asc') return t('sort_price_asc')
    if (s === 'price_desc') return t('sort_price_desc')
    return t('sort_newest')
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
      setTimeout(() => {
        loadProducts()
      }, 0)
    } catch {
      loadProducts()
    }
    loadSettings()
    loadCategories()
  }, [])

  function isFormValid() {
    if (!form.title.trim()) return false
    if (form.price < 0 || form.stock < 0) return false
    return true
  }

  const MAX_IMAGES = 12
  function isValidImageSource(url: string) {
    const trimmed = url.trim()
    if (!trimmed) return false
    if (/^data:image\//i.test(trimmed)) return true
    if (/^https?:\/\//i.test(trimmed)) return true
    return false
  }

  async function saveProduct() {
    if (!isFormValid()) {
      toast.error(t('product_save_invalid'))
      return
    }
    setSaving(true)
    try {
      const imagesRaw = form.imagesInput
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
      const images = Array.from(new Set(imagesRaw))
      if (images.length > MAX_IMAGES) {
        toast.error(`${t('max')} ${MAX_IMAGES} ${t('images_allowed')}`)
        setSaving(false)
        return
      }
      if (!images.every(isValidImageSource)) {
        toast.error(t('product_images_invalid'))
        setSaving(false)
        return
      }
      const payload = {
        title: form.title,
        slug: slugify(form.title),
        description: form.description,
        price: Number(form.price) || 0,
        stock: Number(form.stock) || 0,
        images,
        categoryIds: selectedCategoryIds,
      }
      if (editingId) {
        await api.put(`/api/products/${editingId}`, payload)
        toast.success(t('product_updated'))
      } else {
        await api.post('/api/products', payload)
        toast.success(t('product_created'))
      }
      setForm({ title: '', description: '', price: 0, stock: 0, imagesInput: '' })
      setSelectedCategoryIds([])
      setEditingId(null)
      await loadProducts()
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? (editingId ? t('product_update_error') : t('product_create_error')))
    } finally {
      setSaving(false)
    }
  }

  function normalizeEnabled(val: any): Record<string, boolean> {
    if (!val) return { home: true, products: true, contact: true }
    if (typeof val === 'string') {
      try {
        const parsed = JSON.parse(val)
        if (Array.isArray(parsed)) {
          const obj: Record<string, boolean> = {}
          parsed.forEach((k) => (obj[k] = true))
          return obj
        }
        if (typeof parsed === 'object' && parsed) return parsed as Record<string, boolean>
      } catch {}
    }
    if (typeof val === 'object') return val as Record<string, boolean>
    return { home: true, products: true, contact: true }
  }

  async function loadSettings() {
    setSettingsLoading(true)
    try {
      const { data } = await api.get('/api/admin/settings')
      if (!data) {
        setSettings({
          primaryColor: '#0ea5e9',
          secondaryColor: '#f1f5f9',
          logoUrl: '',
          darkModeDefault: false,
          enabledSections: { home: true, products: true, contact: true },
        })
      } else {
        setSettings({
          primaryColor: data.primaryColor || '#0ea5e9',
          secondaryColor: data.secondaryColor || '#f1f5f9',
          logoUrl: data.logoUrl || '',
          darkModeDefault: !!data.darkModeDefault,
          enabledSections: normalizeEnabled(data.enabledSections),
        })
      }
    } catch (err) {
      console.error(err)
      toast.error(t('settings_error_load'))
    } finally {
      setSettingsLoading(false)
    }
  }

  async function saveSettings() {
    setSettingsSaving(true)
    try {
      await api.put('/api/admin/settings', settings)
      toast.success(t('settings_saved'))
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? t('settings_save_error'))
    } finally {
      setSettingsSaving(false)
    }
  }

  async function deleteProduct(id: number) {
    if (!confirm(t('product_delete_confirm', '¿Eliminar este producto?'))) return
    try {
      await api.delete(`/api/products/${id}`)
      toast.success(t('product_deleted'))
      setProducts(products.filter(p => p.id !== id))
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? t('product_delete_error'))
    }
  }

  async function loadCategories() {
    setCatLoading(true)
    try {
      const { data } = await api.get('/api/categories')
      setCategories(data || [])
    } catch (err) {
      console.error(err)
      toast.error(t('categories_error_load'))
    } finally {
      setCatLoading(false)
    }
  }

  async function saveCategory() {
    if (!catForm.name.trim()) {
      toast.error(t('category_name_required'))
      return
    }
    setCatSaving(true)
    try {
      const payload = { name: catForm.name, slug: catForm.slug || slugify(catForm.name) }
      if (catEditingId) {
        await api.put(`/api/categories/${catEditingId}`, payload)
        toast.success(t('category_updated'))
      } else {
        await api.post('/api/categories', payload)
        toast.success(t('category_created'))
      }
      setCatForm({ name: '', slug: '' })
      setCatEditingId(null)
      await loadCategories()
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? (catEditingId ? t('category_update_error') : t('category_create_error')))
    } finally {
      setCatSaving(false)
    }
  }

  async function deleteCategory(id: number) {
    if (!confirm(t('category_delete_confirm', '¿Eliminar esta categoría? Los vínculos con productos se removerán.'))) return
    try {
      await api.delete(`/api/categories/${id}`)
      toast.success(t('category_deleted'))
      setCategories(categories.filter(c => c.id !== id))
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? t('category_delete_error'))
    }
  }

  return (
    <section>
      <h1 className="text-2xl font-bold mb-4">{t('admin_title')}</h1>
      <div className="sr-only" aria-live="polite" aria-atomic="true">{liveMessage}</div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-4 space-y-3 lg:col-span-1">
          <h2 className="text-lg font-semibold">{t('admin_settings')}</h2>
          {settingsLoading ? (
            <div className="text-neutral-600 dark:text-neutral-300">{t('settings_loading')}</div>
          ) : (
            <>
              <label className="block">
                {t('primary_color')}
                <input
                  className="w-full p-2 rounded border"
                  value={settings.primaryColor}
                  onChange={e => setSettings(s => ({ ...s, primaryColor: e.target.value }))}
                  placeholder="#0ea5e9"
                />
              </label>
              <label className="block">
                {t('secondary_color')}
                <input
                  className="w-full p-2 rounded border"
                  value={settings.secondaryColor}
                  onChange={e => setSettings(s => ({ ...s, secondaryColor: e.target.value }))}
                  placeholder="#f1f5f9"
                />
              </label>
              <label className="block">
                {t('logo_url')}
                <input
                  className="w-full p-2 rounded border"
                  value={settings.logoUrl}
                  onChange={e => setSettings(s => ({ ...s, logoUrl: e.target.value }))}
                  placeholder="https://..."
                />
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.darkModeDefault}
                  onChange={e => setSettings(s => ({ ...s, darkModeDefault: e.target.checked }))}
                />
                {t('dark_mode_default')}
              </label>
              <div>
                <div className="font-medium mb-1">{t('enabled_sections')}</div>
                {['home', 'products', 'contact'].map(key => (
                  <label key={key} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={!!settings.enabledSections[key]}
                      onChange={e => setSettings(s => ({
                        ...s,
                        enabledSections: { ...s.enabledSections, [key]: e.target.checked },
                      }))}
                    />
                    {key}
                  </label>
                ))}
              </div>
              <button className="btn btn-primary" onClick={saveSettings} disabled={settingsSaving}>
                {settingsSaving ? t('saving_settings') : t('save_settings')}
              </button>
            </>
          )}
        </div>
        <div className="card p-4 space-y-3 lg:col-span-2">
          <h2 className="text-lg font-semibold">{editingId ? t('product_edit') : t('product_create')}</h2>
          <Formik
            initialValues={form}
            enableReinitialize
            validationSchema={productSchema}
            onSubmit={async (values, { setSubmitting }) => {
              try {
                const images = values.imagesInput
                  .split(',')
                  .map(s => s.trim())
                  .filter(Boolean)
                const payload = {
                  title: values.title,
                  slug: slugify(values.title),
                  description: values.description,
                  price: Number(values.price) || 0,
                  stock: Number(values.stock) || 0,
                  images,
                  categoryIds: selectedCategoryIds,
                }
                if (editingId) {
                  await api.put(`/api/products/${editingId}`, payload)
                  toast.success(t('product_updated'))
                } else {
                  await api.post('/api/products', payload)
                  toast.success(t('product_created'))
                }
                setForm({ title: '', description: '', price: 0, stock: 0, imagesInput: '' })
                setSelectedCategoryIds([])
                setEditingId(null)
                await loadProducts()
              } catch (err: any) {
                toast.error(
                  err?.response?.data?.message ?? (editingId ? t('product_update_error') : t('product_create_error'))
                )
              } finally {
                setSubmitting(false)
              }
            }}
          >
            {({ isSubmitting, values, setFieldValue }) => (
              <Form className="space-y-3">
                <label className="block">
                  {t('product_title')}
                  <Field name="title" className="w-full p-2 rounded border" placeholder={t('product_title_placeholder')} />
                  <ErrorMessage name="title" component="div" className="text-red-500 text-sm" />
                </label>
                <label className="block">
                  {t('product_description')}
                  <Field as="textarea" rows={3} name="description" className="w-full p-2 rounded border" placeholder={t('product_description_placeholder')} />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    {t('product_price')}
                    <Field type="number" name="price" className="w-full p-2 rounded border" />
                    <ErrorMessage name="price" component="div" className="text-red-500 text-sm" />
                  </label>
                  <label className="block">
                    {t('product_stock')}
                    <Field type="number" name="stock" className="w-full p-2 rounded border" />
                    <ErrorMessage name="stock" component="div" className="text-red-500 text-sm" />
                  </label>
                </div>
                <label className="block">
                  {t('product_images_input')}
                  <Field name="imagesInput" className="w-full p-2 rounded border" placeholder={t('images_input_placeholder')} />
                </label>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      className="p-2 rounded border flex-1"
                      placeholder={t('image_url_add_placeholder')}
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        const urls = parseImageUrls(values.imagesInput)
                        const val = newImageUrl.trim()
                        if (!val) return
                        let merged = Array.from(new Set([...urls, val]))
                        if (merged.length > 12) merged = merged.slice(0, 12)
                        const updated = merged.join(', ')
                        setFieldValue('imagesInput', updated)
                        setNewImageUrl('')
                      }}
                    >
                      {t('add')}
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setFieldValue('imagesInput', '')}
                    >
                      {t('clear_images')}
                    </button>
                  </div>
                  <div
                    className="border border-dashed rounded p-3 text-center text-sm text-neutral-600 dark:text-neutral-300"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={async (e) => {
                      e.preventDefault()
                      const files = e.dataTransfer?.files
                      if (!files || files.length === 0) return
                      const current = parseImageUrls(values.imagesInput)
                      const list = Array.from(files)
                      const reads = list.map(
                        (file) =>
                          new Promise<string>((resolve, reject) => {
                            const reader = new FileReader()
                            reader.onload = () => resolve(String(reader.result))
                            reader.onerror = () => reject(reader.error)
                            reader.readAsDataURL(file)
                          })
                      )
                      try {
                        const dataUrls = await Promise.all(reads)
                        let merged = Array.from(new Set([...current, ...dataUrls]))
                        if (merged.length > 12) merged = merged.slice(0, 12)
                        setFieldValue('imagesInput', merged.join(', '))
                        setImageError('')
                      } catch (err) {
                        console.error(err)
                        setImageError(t('images_read_drag_error'))
                      }
                      }}
                    >
                    {t('drag_drop_images')}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploading}
                      onChange={async (e) => {
                        const files = e.currentTarget.files
                        if (!files || files.length === 0) return
                        const current = parseImageUrls(values.imagesInput)
                        const list = Array.from(files)
                        const reads = list.map(
                          (file) =>
                            new Promise<string>((resolve, reject) => {
                              const reader = new FileReader()
                              reader.onload = () => resolve(String(reader.result))
                              reader.onerror = () => reject(reader.error)
                              reader.readAsDataURL(file)
                            })
                        )
                        try {
                          const dataUrls = await Promise.all(reads)
                          let merged = Array.from(new Set([...current, ...dataUrls]))
                          if (merged.length > 12) merged = merged.slice(0, 12)
                          setFieldValue('imagesInput', merged.join(', '))
                          setImageError('')
                        } catch (err) {
                          console.error(err)
                        setImageError(t('images_read_select_error'))
                        } finally {
                          e.currentTarget.value = ''
                        }
                      }}
                    />
                  </div>
                  <div className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{t('upload_to_server_hint')}</div>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploading}
                      onChange={async (e) => {
                        const files = e.currentTarget.files
                        if (!files || files.length === 0) return
                        const fd = new FormData()
                        Array.from(files).forEach(f => fd.append('images', f))
                        try {
                          setUploading(true)
                          const { data } = await api.post('/api/uploads/images', fd, { headers: { 'Content-Type': 'multipart/form-data' }, onUploadProgress: (ev) => {
                            const total = ev.total ?? ev.loaded
                            const pct = total ? Math.round((ev.loaded / total) * 100) : 0
                            setUploadProgress(pct)
                          } })
                          const received: string[] = Array.isArray(data?.urls) ? data.urls : []
                          const current = parseImageUrls(values.imagesInput)
                          let merged = Array.from(new Set([...current, ...received]))
                          if (merged.length > 12) merged = merged.slice(0, 12)
                          setFieldValue('imagesInput', merged.join(', '))
                          toast.success(t('images_uploaded'))
                        } catch (err: any) {
                          console.error(err)
                          const msg = err?.response?.data?.message || t('images_upload_error')
                          toast.error(msg)
                          setImageError(msg)
                        } finally {
                          setUploading(false)
                          setUploadProgress(0)
                          e.currentTarget.value = ''
                        }
                      }}
                    />
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      className="btn"
                      data-testid="server-images-toggle"
                      onClick={async () => {
                        const open = !serverImagesOpen
                        setServerImagesOpen(open)
                        if (open && serverImages.length === 0) {
                          try {
                            setServerImagesLoading(true)
                            setServerImagesError('')
                            const { data, headers } = await api.get('/api/uploads/images', { params: { page: serverImagesPage, pageSize: serverImagesPageSize, q: serverImagesQuery || undefined } })
                            const list = Array.isArray(data) ? data : []
                            setServerImages(list)
                            const totalCount = Number(headers['x-total-count'] || 0)
                            setServerImagesTotal(totalCount)
                          } catch (err: any) {
                            console.error(err)
                            setServerImagesError(err?.response?.data?.message || t('server_images_error_load'))
                          } finally {
                            setServerImagesLoading(false)
                          }
                        }
                      }}
                    >
                      {serverImagesOpen ? t('server_images_hide') : t('server_images_show')}
                    </button>
                    {serverImagesOpen && (
                      <button
                        type="button"
                        className="btn"
                        onClick={async () => {
                          try {
                            setServerImagesLoading(true)
                            const { data, headers } = await api.get('/api/uploads/images', { params: { page: serverImagesPage, pageSize: serverImagesPageSize, q: serverImagesQuery || undefined } })
                            const list = Array.isArray(data) ? data : []
                            setServerImages(list)
                            const totalCount = Number(headers['x-total-count'] || 0)
                            setServerImagesTotal(totalCount)
                          } catch (err: any) {
                            console.error(err)
                            setServerImagesError(err?.response?.data?.message || t('server_images_error_load'))
                          } finally {
                            setServerImagesLoading(false)
                          }
                        }}
                      >
                        {t('refresh')}
                      </button>
                    )}
                  </div>
                  {serverImagesOpen && (
                    <div className="mt-2">
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          className="p-2 rounded border"
                          placeholder={t('search_by_name')}
                          value={serverImagesQuery}
                          onChange={(e) => setServerImagesQuery(e.target.value)}
                        />
                        <select
                          className="p-2 rounded border"
                          value={serverImagesPageSize}
                          onChange={(e) => setServerImagesPageSize(Number(e.target.value))}
                        >
                          <option value={12}>12</option>
                          <option value={24}>24</option>
                          <option value={48}>48</option>
                        </select>
                        <button
                          type="button"
                          className="btn"
                          onClick={async () => {
                            try {
                              setServerImagesLoading(true)
                              const { data, headers } = await api.get('/api/uploads/images', { params: { page: 1, pageSize: serverImagesPageSize, q: serverImagesQuery || undefined } })
                              const list = Array.isArray(data) ? data : []
                              setServerImages(list)
                              const totalCount = Number(headers['x-total-count'] || 0)
                              setServerImagesTotal(totalCount)
                              setServerImagesPage(1)
                            } catch (err: any) {
                              console.error(err)
                            setServerImagesError(err?.response?.data?.message || t('server_images_error_load'))
                            } finally {
                              setServerImagesLoading(false)
                            }
                          }}
                        >
                          {t('search')}
                        </button>
                      </div>
                      {serverImagesLoading && (
                        <div className="text-neutral-600 dark:text-neutral-300">{t('server_images_loading')}</div>
                      )}
                      {serverImagesError && (
                        <div className="text-red-600 text-sm">{serverImagesError}</div>
                      )}
                      {!serverImagesLoading && !serverImagesError && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                          {serverImages.map((img, idx) => (
                            <div
                              key={img.filename}
                              className="relative focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-1 rounded"
                              tabIndex={0}
                              role="button"
                              data-testid="server-image-item"
                              aria-label={t('preview_alt')}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  const items = serverImages.map((i) => i.url)
                                  setPreviewItems(items)
                                  setPreviewIndex(idx)
                                  setPreviewUrl(img.url)
                                }
                              }}
                            >
                              <img
                                src={img.thumbUrl || img.url}
                                alt={img.filename}
                                className="w-full aspect-square object-cover rounded border cursor-zoom-in"
                                data-testid="server-image-thumb"
                                onClick={() => {
                                  const items = serverImages.map((i) => i.url)
                                  setPreviewItems(items)
                                  setPreviewIndex(idx)
                                  setPreviewUrl(img.url)
                                }}
                              />
                              <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between gap-1">
                                <button
                                  type="button"
                                  className="px-2 py-1 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border"
                                  onClick={() => {
                                    const current = parseImageUrls(values.imagesInput)
                                    let merged = Array.from(new Set([img.url, ...current]))
                                    if (merged.length > 12) merged = merged.slice(0, 12)
                                    setFieldValue('imagesInput', merged.join(', '))
                                  }}
                                >
                                  {t('add_to_product')}
                                </button>
                                <button
                                  type="button"
                                  className="px-2 py-1 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border"
                                  onClick={async () => {
                                    try {
                                      await api.delete(`/api/uploads/images/${img.filename}`)
                                      setServerImages((prev) => prev.filter((f) => f.filename !== img.filename))
                                      const urls = parseImageUrls(values.imagesInput)
                                      const updated = urls.filter((u) => u !== img.url).join(', ')
                                      setFieldValue('imagesInput', updated)
                                      toast.success(t('image_server_deleted'))
                                      } catch (err: any) {
                                      console.error(err)
                                      toast.error(err?.response?.data?.message || t('image_server_delete_error'))
                                      }
                                  }}
                                >
                                  {t('delete')}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {!serverImagesLoading && !serverImagesError && (
                        <div className="flex items-center justify-between mt-2">
                          <div className="text-sm text-neutral-600 dark:text-neutral-300">{t('pagination_total')} {serverImagesTotal}</div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              className="btn"
                              disabled={serverImagesPage <= 1}
                              onClick={async () => {
                                try {
                                  setServerImagesLoading(true)
                                  const next = Math.max(1, serverImagesPage - 1)
                                  const { data, headers } = await api.get('/api/uploads/images', { params: { page: next, pageSize: serverImagesPageSize, q: serverImagesQuery || undefined } })
                                  const list = Array.isArray(data) ? data : []
                                  setServerImages(list)
                                  const totalCount = Number(headers['x-total-count'] || 0)
                                  setServerImagesTotal(totalCount)
                                  setServerImagesPage(next)
                                } catch (err: any) {
                                  console.error(err)
                        setServerImagesError(err?.response?.data?.message || t('server_images_error_load'))
                                } finally {
                                  setServerImagesLoading(false)
                                }
                              }}
                            >
                              {t('pagination_prev')}
                            </button>
                            <span className="text-sm">{t('pagination_page')} {serverImagesPage}</span>
                            <button
                              type="button"
                              className="btn"
                              disabled={(serverImagesPage * serverImagesPageSize) >= serverImagesTotal}
                              onClick={async () => {
                                try {
                                  setServerImagesLoading(true)
                                  const next = serverImagesPage + 1
                                  const { data, headers } = await api.get('/api/uploads/images', { params: { page: next, pageSize: serverImagesPageSize, q: serverImagesQuery || undefined } })
                                  const list = Array.isArray(data) ? data : []
                                  setServerImages(list)
                                  const totalCount = Number(headers['x-total-count'] || 0)
                                  setServerImagesTotal(totalCount)
                                  setServerImagesPage(next)
                                } catch (err: any) {
                                  console.error(err)
                        setServerImagesError(err?.response?.data?.message || t('server_images_error_load'))
                                } finally {
                                  setServerImagesLoading(false)
                                }
                              }}
                            >
                              {t('pagination_next')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  <Modal
                    open={!!previewUrl}
                    onClose={() => setPreviewUrl(null)}
                    title={t('preview')}
                  >
                    {previewUrl ? (
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2 text-sm">
                          {(() => {
                            const current = serverImages.find((i) => i.url === previewUrl)
                            const name = current?.filename || (previewUrl.split('/').pop() || t('unknown'))
                            const size = current?.size
                            const created = current?.createdAt ? new Date(current.createdAt) : null
                            const sizeLabel = typeof size === 'number' ? (size >= 1024 * 1024 ? `${(size / (1024 * 1024)).toFixed(2)} MB` : `${(size / 1024).toFixed(2)} KB`) : ''
                            return (
                              <div className="truncate" title={name}>
                                {name} {sizeLabel ? `• ${sizeLabel}` : ''} {created ? `• ${created.toLocaleString()}` : ''}{previewDim ? ` • ${previewDim.w}×${previewDim.h}` : ''}
                              </div>
                            )
                          })()}
                          <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="px-2 py-1 rounded border"
                            onClick={() => setShowModalHelp((v) => !v)}
                            title={showModalHelp ? 'Ocultar ayuda' : 'Mostrar ayuda'}
                            data-testid="modal-help-toggle"
                          >{showModalHelp ? 'Ayuda ▲' : 'Ayuda ▼'}</button>
                            <button
                              type="button"
                              className="px-2 py-1 rounded border"
                              disabled={modalBusy}
                          onClick={async () => {
                            if (!previewUrl) return
                            try {
                              await navigator.clipboard.writeText(previewUrl)
                              toast.success(t('copied_to_clipboard'))
                              setLiveMessage(t('copied_to_clipboard'))
                            } catch {
                              toast.error(t('copy_url_failed'))
                            }
                          }}
                          title={t('copy_url_image')}
                          aria-label={t('copy_url_image')}
                        >{t('copy_url')}</button>
                            <button type="button" className="px-2 py-1 rounded border" disabled={modalBusy} onClick={() => setPreviewZoom((z) => Math.max(0.25, z - 0.25))}>-
                            </button>
                            <span>{Math.round(previewZoom * 100)}%</span>
                            <button type="button" className="px-2 py-1 rounded border" disabled={modalBusy} onClick={() => setPreviewZoom((z) => Math.min(5, z + 0.25))}>+
                            </button>
                            <button type="button" className="px-2 py-1 rounded border" disabled={modalBusy} onClick={() => setPreviewZoom(1)}>{t('reset')}</button>
                            <span className="px-2 py-1 text-xs rounded border bg-secondary-100 dark:bg-neutral-800">
                              {previewIndex + 1} / {previewItems.length}
                            </span>
                            <button
                              type="button"
                              className="px-2 py-1 rounded border"
                              onClick={() => {
                                if (previewIndex > 0) {
                                  const idx = previewIndex - 1
                                  setPreviewIndex(idx)
                                  setPreviewUrl(previewItems[idx])
                                }
                              }}
                              disabled={modalBusy || previewIndex <= 0}
                            >{t('prev')}</button>
                            <button
                              type="button"
                              className="px-2 py-1 rounded border"
                              onClick={() => {
                                if (previewIndex < previewItems.length - 1) {
                                  const idx = previewIndex + 1
                                  setPreviewIndex(idx)
                                  setPreviewUrl(previewItems[idx])
                                }
                              }}
                              disabled={modalBusy || previewIndex >= previewItems.length - 1}
                            >{t('next')}</button>
                            {(() => {
                              const urls = parseImageUrls(values.imagesInput)
                              const inForm = previewUrl ? urls.includes(previewUrl) : false
                              const inServer = previewUrl ? serverImages.some((i) => i.url === previewUrl) : false
                              return (
                                <>
                                  {inForm && (
                                    <>
                                      <button
                                        type="button"
                                        className="px-2 py-1 rounded border"
                                        disabled={modalBusy}
                                        onClick={() => {
                                          if (!previewUrl) return
                                          if (!confirm(t('remove_image_confirm'))) return
                                          const urls = parseImageUrls(values.imagesInput)
                                          if (!urls.includes(previewUrl)) return
                                          const updated = urls.filter((u) => u !== previewUrl)
                                          setFieldValue('imagesInput', updated.join(', '))
                                          const newItems = previewItems.filter((u) => u !== previewUrl)
                                          setPreviewItems(newItems)
                                          if (newItems.length === 0) {
                                            setPreviewUrl(null)
                                            return
                                          }
                                          const nextIdx = Math.min(previewIndex, newItems.length - 1)
                                          setPreviewIndex(nextIdx)
                                          setPreviewUrl(newItems[nextIdx])
                                        }}
                                      >{t('remove')}</button>
                                       <button
                                         type="button"
                                         className="px-2 py-1 rounded border"
                                         disabled={modalBusy}
                                         onClick={() => {
                                           if (!previewUrl) return
                                           if (!confirm(t('principal'))) return
                                           const urls = parseImageUrls(values.imagesInput)
                                           if (!urls.includes(previewUrl)) return
                                           const reordered = [previewUrl, ...urls.filter((u) => u !== previewUrl)]
                                           setFieldValue('imagesInput', reordered.join(', '))
                                           setPreviewItems(reordered)
                                           setPreviewIndex(0)
                                           setPreviewUrl(previewUrl)
                                           toast.success('Imagen establecida como principal')
                                         }}
                                       >Principal</button>
                                    </>
                                  )}
                                  {inServer && (
                                    <button
                                      type="button"
                                      className="px-2 py-1 rounded border"
                                      disabled={modalBusy}
                                      onClick={async () => {
                                        if (!previewUrl) return
                                        let filename = ''
                                        try {
                                          const u = new URL(previewUrl)
                                          filename = u.pathname.split('/').pop() || ''
                                        } catch {
                                          filename = previewUrl.split('/').pop() || ''
                                        }
                                        if (!filename) return
                                        if (!confirm('¿Borrar del servidor esta imagen?')) return
                                        setModalBusy(true)
                                        try {
                                          await api.delete(`/api/uploads/images/${filename}`)
                                          setServerImages((prev) => prev.filter((f) => f.filename !== filename))
                                          const urls = parseImageUrls(values.imagesInput)
                                          if (urls.includes(previewUrl)) {
                                            const updated = urls.filter((u) => u !== previewUrl)
                                            setFieldValue('imagesInput', updated.join(', '))
                                          }
                                          const newItems = previewItems.filter((u) => u !== previewUrl)
                                          setPreviewItems(newItems)
                                          if (newItems.length === 0) {
                                            setPreviewUrl(null)
                                          toast.success(t('image_server_deleted'))
                                          return
                                          }
                                          const nextIdx = Math.min(previewIndex, newItems.length - 1)
                                          setPreviewIndex(nextIdx)
                                          setPreviewUrl(newItems[nextIdx])
                                          toast.success(t('image_server_deleted'))
                                        } catch (err: any) {
                                          console.error(err)
                                          toast.error(err?.response?.data?.message || t('image_server_delete_error'))
                                        } finally {
                                          setModalBusy(false)
                                        }
                                      }}
                                    >{t('delete_server')}</button>
                                  )}
                                  {inServer && (
                                    <div className="flex items-center gap-2">
                                      {(() => {
                                        const urls = parseImageUrls(values.imagesInput)
                                        const isPrincipal = inForm && urls[0] === previewUrl
                                        return (
                                          <>
                                            {inForm && (
                                              <span
                                                className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 border border-green-200"
                                                title={t('image_in_product_title')}
                                              >
                                                {t('in_product')}
                                              </span>
                                            )}
                                            {isPrincipal && (
                                              <span
                                                className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-700 border border-blue-200"
                                                title={t('primary_image_title')}
                                              >
                                                {t('primary')}
                                              </span>
                                            )}
                                          </>
                                        )
                                      })()}
                                      <button
                                        type="button"
                                        className="px-2 py-1 rounded border"
                                        disabled={modalBusy || inForm || parseImageUrls(values.imagesInput).length >= MAX_IMAGES}
                                        title={inForm ? t('already_in_product') : (parseImageUrls(values.imagesInput).length >= MAX_IMAGES ? `${t('max')} ${MAX_IMAGES} ${t('images')}` : '')}
                                        onClick={() => {
                                          if (!previewUrl) return
                                          const urls = parseImageUrls(values.imagesInput)
                                          if (urls.length >= MAX_IMAGES) {
                                            toast.error(`${t('max')} ${MAX_IMAGES} ${t('images_allowed')}`)
                                            return
                                          }
                                          const merged = Array.from(new Set([previewUrl, ...urls]))
                                          setFieldValue('imagesInput', merged.join(', '))
                                          toast.success(t('image_added'))
                                        }}
                                      >{t('add_to_product')}</button>
                                      <button
                                        type="button"
                                        className="px-2 py-1 rounded border"
                                        disabled={modalBusy || previewZoom === 1}
                                        title={previewZoom === 1 ? t('reset_zoom') : ''}
                                        onClick={() => setPreviewZoom(1)}
                                      >{t('reset_zoom')}</button>
                                    </div>
                                  )}
                                </>
                              )
                            })()}
                          </div>
                          {showModalHelp && (
                            <div className="mt-2 text-xs text-gray-600 space-y-1" data-testid="modal-help-content">
                              <div className="font-medium">{t('modal_quick_help')}</div>
                              <div>{t('modal_shortcuts_esc')}</div>
                              <div>{t('modal_shortcuts_arrows')}</div>
                              <div>{t('modal_shortcuts_zoom')}</div>
                              <div>{t('reset_zoom_hint')}</div>
                              <div>{t('modal_dimensions')}</div>
                              <div>{t('modal_in_form')}</div>
                              <div>{t('modal_primary')}</div>
                              <div className="text-gray-500">{t('modal_processing_hint')}</div>
                            </div>
                          )}
                          <div className="mt-2 text-xs text-gray-500 flex items-center gap-2">
                            <span>{t('modal_shortcuts_label')} {t('modal_shortcuts_summary')}</span>
                            <span className="text-gray-400">· Zoom: {Math.round(previewZoom * 100)}%</span>
                          </div>
                          {previewUrl && (
                            <div className="mt-1 text-xs text-gray-600">
                              {(() => {
                                let filename = ''
                                try {
                                  const u = new URL(previewUrl)
                                  filename = u.pathname.split('/').pop() || ''
                                } catch {
                                  filename = previewUrl.split('/').pop() || ''
                                }
                                const urls = parseImageUrls(values.imagesInput)
                                const inForm = urls.includes(previewUrl)
                                const inServer = serverImages.some((f) => previewUrl.includes(f.filename))
                                return (
                                  <span>
                                    {t('origin')}: {inForm ? t('form') : inServer ? t('server') : t('unknown')} · {t('name')}: {filename}
                                  </span>
                                )
                              })()}
                            </div>
                          )}
                        </div>
                        <div className="max-h-[70vh] overflow-auto relative">
                          {modalBusy && (
                            <div className="absolute inset-0 bg-black/10 dark:bg-white/10 flex items-center justify-center">
                              <div className="flex items-center gap-2 text-sm px-3 py-2 rounded bg-secondary-100 dark:bg-neutral-800 border">
                                <span className="h-4 w-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                                <span>Procesando...</span>
                              </div>
                            </div>
                          )}
                          <img
                            src={previewUrl}
                            alt="Previsualización"
                            className="w-auto mx-auto"
                            style={{ transform: `scale(${previewZoom})`, transformOrigin: 'center center' }}
                            onLoad={(e) => {
                              const el = e.currentTarget as HTMLImageElement
                              if (el.naturalWidth && el.naturalHeight) {
                                setPreviewDim({ w: el.naturalWidth, h: el.naturalHeight })
                              } else {
                                setPreviewDim(null)
                              }
                            }}
                          />
                        </div>
                      </div>
                    ) : null}
                  </Modal>
                  {imageError && (
                    <div className="text-red-600 text-sm">{imageError}</div>
                  )}
                  {uploading && (
                    <div className="mt-2">
                      <div className="text-sm">Subiendo... {uploadProgress}%</div>
                      <div className="h-2 bg-secondary-100 dark:bg-neutral-800 rounded">
                        <div className="h-2 bg-primary-500 rounded" style={{ width: `${uploadProgress}%` }} />
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                    {parseImageUrls(values.imagesInput).map((url, idx) => (
                      <div
                        key={idx}
                        className="relative focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-1 rounded"
                        tabIndex={0}
                        data-testid="editor-image-item"
                        aria-busy={gridBusyUrls.includes(url)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const items = parseImageUrls(values.imagesInput)
                            setPreviewItems(items)
                            setPreviewIndex(idx)
                            setPreviewUrl(url)
                          }
                          if (e.key === 'Delete') {
                            if (!confirm(t('remove_image_confirm'))) return
                            const urls = parseImageUrls(values.imagesInput)
                            const updated = urls.filter((u) => u !== url).join(', ')
                            setFieldValue('imagesInput', updated)
                          }
                        }}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', String(idx))
                        }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault()
                          const fromStr = e.dataTransfer.getData('text/plain')
                          const from = Number(fromStr)
                          if (Number.isNaN(from)) return
                          const to = idx
                          const urls = parseImageUrls(values.imagesInput)
                          if (from < 0 || from >= urls.length || to < 0 || to >= urls.length) return
                          const item = urls[from]
                          const arr = urls.filter((_, i) => i !== from)
                          arr.splice(to, 0, item)
                          setFieldValue('imagesInput', arr.join(', '))
                        }}
                      >
                        <img
                          src={url}
                          alt={`img-${idx}`}
                          className="w-full aspect-square object-cover rounded border cursor-zoom-in"
                          data-testid="editor-image-thumb"
                          onClick={() => {
                            const items = parseImageUrls(values.imagesInput)
                            setPreviewItems(items)
                            setPreviewIndex(idx)
                            setPreviewUrl(url)
                          }}
                        />
                        {idx === 0 && (
                          <div className="absolute top-1 left-1 right-1 flex justify-center pointer-events-none">
                            <span
                              className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-700 border border-blue-200"
                              title="Imagen principal"
                            >
                              Principal
                            </span>
                          </div>
                        )}
                        {gridBusyUrls.includes(url) && (
                          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/30 text-white rounded">
                            <svg
                              className="animate-spin h-6 w-6 mb-2 text-white"
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              ></circle>
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                              ></path>
                            </svg>
                            <span className="text-sm">Procesando...</span>
                          </div>
                        )}
                        <button
                          type="button"
                          className="absolute top-1 left-1 px-2 py-1 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                          title={t('copy_url_image')}
                          aria-label={t('copy_url_image')}
                          disabled={gridBusyUrls.includes(url)}
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(url)
                              toast.success(t('copied_to_clipboard'))
                              setLiveMessage(t('copied_to_clipboard'))
                            } catch (err) {
                              console.error(err)
                              toast.error(t('copy_url_failed'))
                            }
                          }}
                        >
                          {t('copy_url')}
                        </button>
                        <button
                          type="button"
                          className="absolute top-1 right-1 px-2 py-1 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                          title={t('remove_image_confirm')}
                          aria-label={t('remove_image_confirm')}
                          disabled={gridBusyUrls.includes(url)}
                          onClick={() => {
                            if (!confirm(t('remove_image_confirm'))) return
                            const urls = parseImageUrls(values.imagesInput)
                            const updated = urls.filter((u) => u !== url).join(', ')
                            setFieldValue('imagesInput', updated)
                            setLiveMessage(t('remove'))
                          }}
                        >
                          Quitar
                        </button>
                        {(() => {
                          const apiBase = (import.meta.env.VITE_API_URL || 'http://localhost:4000') as string
                          const prefix = apiBase.replace(/\/$/, '') + '/uploads/'
                          const isServerUrl = url.startsWith(prefix)
                          if (!isServerUrl) return null
                          let filename = ''
                          try {
                            const u = new URL(url)
                            filename = u.pathname.split('/').pop() || ''
                          } catch {
                            filename = url.split('/').pop() || ''
                          }
                          return (
                            <button
                              type="button"
                              className="absolute bottom-1 right-1 px-2 py-1 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                              title={t('delete_server_image_title')}
                              aria-label={t('delete_server_image_title')}
                              disabled={gridBusyUrls.includes(url)}
                              onClick={async () => {
                                if (!confirm(t('confirm_delete_server'))) return
                                if (!filename) return
                                setGridBusyUrls((prev) => Array.from(new Set([...prev, url])))
                                try {
                                  await api.delete(`/api/uploads/images/${filename}`)
                                  const urls = parseImageUrls(values.imagesInput)
                                  const updated = urls.filter((u) => u !== url).join(', ')
                                  setFieldValue('imagesInput', updated)
                                  toast.success(t('image_server_deleted'))
                                  setLiveMessage(t('image_server_deleted'))
                                } catch (err: any) {
                                  console.error(err)
                                  toast.error(err?.response?.data?.message || t('image_server_delete_error'))
                                } finally {
                                  setGridBusyUrls((prev) => prev.filter((u) => u !== url))
                                }
                              }}
                            >
                              {t('delete_server')}
                            </button>
                          )
                        })()}
                        <button
                          type="button"
                          className="absolute bottom-1 right-1 px-2 py-1 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                          title={t('set_principal')}
                          aria-label={t('set_principal')}
                          disabled={gridBusyUrls.includes(url)}
                          onClick={() => {
                            if (!confirm(t('confirm_set_principal'))) return
                            const urls = parseImageUrls(values.imagesInput)
                            const reordered = [url, ...urls.filter((u) => u !== url)]
                            setFieldValue('imagesInput', reordered.join(', '))
                            toast.success(t('image_set_principal'))
                            setLiveMessage(t('image_set_principal'))
                          }}
                        >
                          {t('principal')}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="font-medium">Categorías</div>
                  {catLoading ? (
                    <div className="text-neutral-600 dark:text-neutral-300">{t('categories_loading')}</div>
                  ) : categories.length === 0 ? (
                    <div className="text-neutral-600 dark:text-neutral-300">{t('categories_empty_hint')}</div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {categories.map((c) => {
                        const checked = selectedCategoryIds.includes(c.id)
                        return (
                          <label key={c.id} className={`px-2 py-1 rounded border cursor-pointer ${checked ? 'bg-secondary-100 dark:bg-neutral-800' : ''}`}>
                            <input
                              type="checkbox"
                              className="mr-2"
                              checked={checked}
                              onChange={(e) => {
                                setSelectedCategoryIds((prev) => {
                                  if (e.target.checked) return [...prev, c.id]
                                  return prev.filter((id) => id !== c.id)
                                })
                              }}
                            />
                            {c.name}
                          </label>
                        )
                      })}
                    </div>
                  )}
                  {selectedCategoryIds.length > 0 && (
                    <button type="button" className="btn" onClick={() => setSelectedCategoryIds([])}>{t('clear_selection')}</button>
                  )}
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="btn btn-primary" disabled={isSubmitting || uploading}>
                    {isSubmitting ? (editingId ? 'Actualizando...' : 'Creando...') : (editingId ? 'Actualizar producto' : 'Crear producto')}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setEditingId(null)
                        setForm({ title: '', description: '', price: 0, stock: 0, imagesInput: '' })
                        setSelectedCategoryIds([])
                      }}
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </Form>
            )}
          </Formik>
          <div className="space-y-2">
            <div className="font-medium">{t('categories_title')}</div>
            {catLoading ? (
              <div className="text-neutral-600 dark:text-neutral-300">{t('categories_loading')}</div>
            ) : categories.length === 0 ? (
              <div className="text-neutral-600 dark:text-neutral-300">{t('categories_empty_hint')}</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => {
                  const checked = selectedCategoryIds.includes(c.id)
                  return (
                    <label key={c.id} className={`px-2 py-1 rounded border cursor-pointer ${checked ? 'bg-secondary-100 dark:bg-neutral-800' : ''}`}>
                      <input
                        type="checkbox"
                        className="mr-2"
                        checked={checked}
                        onChange={(e) => {
                          setSelectedCategoryIds((prev) => {
                            if (e.target.checked) return [...prev, c.id]
                            return prev.filter((id) => id !== c.id)
                          })
                        }}
                      />
                      {c.name}
                    </label>
                  )
                })}
              </div>
            )}
            {selectedCategoryIds.length > 0 && (
              <button className="btn" onClick={() => setSelectedCategoryIds([])}>{t('clear_selection')}</button>
            )}
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary" onClick={saveProduct} disabled={saving}>
              {saving ? (editingId ? t('product_action_updating') : t('product_action_creating')) : (editingId ? t('product_action_update') : t('product_action_create'))}
            </button>
            {editingId && (
              <button
                className="btn"
                onClick={() => {
                  setEditingId(null)
                  setForm({ title: '', description: '', price: 0, stock: 0, imagesInput: '' })
                  setSelectedCategoryIds([])
                }}
              >
                {t('cancel')}
              </button>
            )}
          </div>
        </div>

        <div className="card p-4 lg:col-span-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">{t('products_title')}</h2>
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
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
              <button className="btn" onClick={() => { setPage(1); loadProducts() }} disabled={loading}>{loading ? t('searching') : t('search')}</button>
              <button className="btn" onClick={clearFilters} disabled={loading}>{t('clear')}</button>
              <button className="btn" onClick={loadProducts} disabled={loading}>{loading ? t('updating') : t('refresh')}</button>
            </div>
          </div>
          {(search || selectedCategoryId !== '' || sort !== 'newest' || minPrice || maxPrice) && (
            <div className="mb-3 flex flex-wrap gap-2">
              {search && (
                <Chip
                  label={`${t('search')}: ${search}`}
                  selected
                  onRemove={() => { setSearch(''); setPage(1); loadProducts() }}
                />
              )}
              {selectedCategoryId !== '' && (
                <Chip
                  label={`${t('category')}: ${categories.find(c => c.id === selectedCategoryId)?.name ?? selectedCategoryId}`}
                  selected
                  onRemove={() => { setSelectedCategoryId(''); setPage(1); loadProducts() }}
                />
              )}
              {sort !== 'newest' && (
                <Chip
                  label={`${t('order')}: ${sortLabel(sort)}`}
                  selected
                  onRemove={() => { setSort('newest'); setPage(1); loadProducts() }}
                />
              )}
              {minPrice && (
                <Chip
                  label={`${t('min_price_placeholder')} ${minPrice}`}
                  selected
                  onRemove={() => { setMinPrice(''); setPage(1); loadProducts() }}
                />
              )}
              {maxPrice && (
                <Chip
                  label={`${t('max_price_placeholder')} ${maxPrice}`}
                  selected
                  onRemove={() => { setMaxPrice(''); setPage(1); loadProducts() }}
                />
              )}
            </div>
          )}
          {loading ? (
            <div className="text-neutral-600 dark:text-neutral-300">{t('products_loading')}</div>
          ) : products.length === 0 ? (
            <div className="text-neutral-600 dark:text-neutral-300">{t('products_empty')}</div>
          ) : (
            <div className="space-y-2">
              {products.map(p => (
                <div key={p.id} className="p-3 rounded border border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {p.images && p.images[0] ? (
                      <img src={p.images[0]} alt={p.title} className="w-12 h-12 rounded object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded bg-secondary-100 dark:bg-neutral-800" />
                    )}
                    <div>
                      <div className="font-medium">{p.title}</div>
                      <div className="text-sm text-neutral-600 dark:text-neutral-300">${p.price.toFixed(2)} · {t('stock')}: {p.stock}</div>
                      {p.categories?.length ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {p.categories.map((c) => (
                            <span key={c.id} className="px-2 py-0.5 text-xs rounded bg-secondary-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">{c.name}</span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className="btn"
                  onClick={() => {
                    setEditingId(p.id)
                    setForm({
                      title: p.title,
                      description: p.description,
                      price: p.price,
                      stock: p.stock,
                      imagesInput: (p.images || []).join(', '),
                    })
                    setSelectedCategoryIds((p.categories || []).map(c => c.id))
                  }}
                >
                  {t('edit')}
                </button>
                <button className="btn" onClick={() => deleteProduct(p.id)}>{t('delete')}</button>
              </div>
            </div>
              ))}
              <div className="flex items-center justify-between pt-2">
                <div className="text-sm text-neutral-600 dark:text-neutral-300">{t('pagination_total')} {total}</div>
                <div className="flex items-center gap-2">
                  <button className="btn" disabled={page <= 1} onClick={() => { setPage(p => Math.max(1, p - 1)); loadProducts() }}>{t('pagination_prev')}</button>
                  <span className="text-sm">{t('pagination_page')} {page}</span>
                  <button className="btn" disabled={(page * pageSize) >= total} onClick={() => { setPage(p => p + 1); loadProducts() }}>{t('pagination_next')}</button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card p-4 lg:col-span-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">{t('categories_title')}</h2>
            <button className="btn" onClick={loadCategories} disabled={catLoading}>{catLoading ? t('updating') : t('refresh')}</button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="space-y-3 lg:col-span-1">
              <h3 className="font-medium">{catEditingId ? t('category_edit') : t('category_create')}</h3>
              <label className="block">
                {t('category_name_label')}
                <input
                  className="w-full p-2 rounded border"
                  value={catForm.name}
                  onChange={e => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder={t('category_name_placeholder')}
                />
              </label>
              <label className="block">
                {t('category_slug_label')}
                <input
                  className="w-full p-2 rounded border"
                  value={catForm.slug}
                  onChange={e => setCatForm({ ...catForm, slug: e.target.value })}
                  placeholder={t('category_slug_placeholder')}
                />
              </label>
              <div className="flex gap-2">
                <button className="btn btn-primary" onClick={saveCategory} disabled={catSaving}>
                  {catSaving ? (catEditingId ? t('category_action_updating') : t('category_action_creating')) : (catEditingId ? t('category_action_update') : t('category_action_create'))}
                </button>
                {catEditingId && (
                  <button
                    className="btn"
                    onClick={() => {
                      setCatEditingId(null)
                      setCatForm({ name: '', slug: '' })
                    }}
                  >
                    {t('category_cancel')}
                  </button>
                )}
              </div>
            </div>
            <div className="lg:col-span-2">
              {catLoading ? (
                <div className="text-neutral-600 dark:text-neutral-300">{t('categories_loading')}</div>
              ) : categories.length === 0 ? (
                <div className="text-neutral-600 dark:text-neutral-300">{t('categories_empty')}</div>
              ) : (
                <div className="space-y-2">
                  {categories.map(c => (
                    <div key={c.id} className="p-3 rounded border border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                      <div>
                        <div className="font-medium">{c.name}</div>
                        <div className="text-sm text-neutral-600 dark:text-neutral-300">/{c.slug}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          className="btn"
                          onClick={() => {
                            setCatEditingId(c.id)
                            setCatForm({ name: c.name, slug: c.slug })
                          }}
                        >
                          {t('edit')}
                        </button>
                        <button className="btn" onClick={() => deleteCategory(c.id)}>{t('delete')}</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
  function parseImageUrls(val: string): string[] {
    return (val || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
  }