import { Router } from 'express'
import { prisma } from '../prisma'
import { requireAuth, requireAdmin } from '../middleware/auth'

const router = Router()

// List products with optional search and pagination
router.get('/', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const take = req.query.take ? Number(req.query.take) : (req.query.limit ? Number(req.query.limit) : undefined)
  const skip = req.query.skip ? Number(req.query.skip) : 0
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest'
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined

  const where: any = {}
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { slug: { contains: q, mode: 'insensitive' } },
    ]
  }
  if (categoryId) {
    where.categories = { some: { categoryId } }
  }
  if (typeof minPrice === 'number' && !Number.isNaN(minPrice)) {
    where.price = { ...(where.price || {}), gte: minPrice }
  }
  if (typeof maxPrice === 'number' && !Number.isNaN(maxPrice)) {
    where.price = { ...(where.price || {}), lte: maxPrice }
  }

  let orderBy: any = { createdAt: 'desc' }
  if (sort === 'price_asc') orderBy = { price: 'asc' }
  else if (sort === 'price_desc') orderBy = { price: 'desc' }
  else orderBy = { createdAt: 'desc' }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      take,
      skip,
      where: Object.keys(where).length ? where : undefined,
      orderBy,
      include: { categories: { include: { category: true } } },
    }),
    prisma.product.count({ where: Object.keys(where).length ? where : undefined }),
  ])

  const mapped = products.map(p => ({
    ...p,
    categories: p.categories.map(pc => pc.category),
  }))
  res.set('X-Total-Count', String(total))
  res.json(mapped)
})

// Get single product
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id)
  const p = await prisma.product.findUnique({
    where: { id },
    include: { categories: { include: { category: true } } },
  })
  if (!p) return res.status(404).json({ message: 'Producto no encontrado' })
  res.json({ ...p, categories: p.categories.map(pc => pc.category) })
})

// Admin: create product
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { title, slug, description, price, images, stock, categoryIds } = req.body as any
  try {
    const created = await prisma.product.create({
      data: {
        title,
        slug,
        description,
        price,
        images: JSON.stringify(images || []),
        stock,
        categories: {
          create: (categoryIds || []).map((cid: number) => ({ categoryId: cid })),
        },
      },
      include: { categories: { include: { category: true } } },
    })
    res.json({ ...created, categories: created.categories.map(pc => pc.category) })
  } catch (e: any) {
    res.status(400).json({ message: e.message || 'Error al crear producto' })
  }
})

// Admin: update product
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  const { title, slug, description, price, images, stock, categoryIds } = req.body as any
  try {
    await prisma.productCategory.deleteMany({ where: { productId: id } })
    const updated = await prisma.product.update({
      where: { id },
      data: {
        title,
        slug,
        description,
        price,
        images: JSON.stringify(images || []),
        stock,
        categories: {
          create: (categoryIds || []).map((cid: number) => ({ categoryId: cid })),
        },
      },
      include: { categories: { include: { category: true } } },
    })
    res.json({ ...updated, categories: updated.categories.map(pc => pc.category) })
  } catch (e: any) {
    res.status(400).json({ message: e.message || 'Error al actualizar producto' })
  }
})

// Admin: delete product
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  await prisma.product.delete({ where: { id } })
  res.json({ ok: true })
})

export default router