import { Router } from 'express'
import { prisma } from '../prisma'
import { requireAuth, requireAdmin } from '../middleware/auth'

const router = Router()

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

// List categories
router.get('/', async (_req, res) => {
  const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } })
  res.json(categories)
})

// Create category (admin)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { name, slug } = req.body as { name: string; slug?: string }
  if (!name?.trim()) return res.status(400).json({ message: 'Nombre requerido' })
  const useSlug = (slug && slug.trim()) ? slugify(slug) : slugify(name)
  try {
    const created = await prisma.category.create({ data: { name, slug: useSlug } })
    res.json(created)
  } catch (e: any) {
    res.status(400).json({ message: e.message || 'Error al crear categoría' })
  }
})

// Update category (admin)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  const { name, slug } = req.body as { name: string; slug?: string }
  if (!name?.trim()) return res.status(400).json({ message: 'Nombre requerido' })
  const useSlug = (slug && slug.trim()) ? slugify(slug) : slugify(name)
  try {
    const updated = await prisma.category.update({ where: { id }, data: { name, slug: useSlug } })
    res.json(updated)
  } catch (e: any) {
    res.status(400).json({ message: e.message || 'Error al actualizar categoría' })
  }
})

// Delete category (admin)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  try {
    await prisma.productCategory.deleteMany({ where: { categoryId: id } })
    await prisma.category.delete({ where: { id } })
    res.json({ ok: true })
  } catch (e: any) {
    res.status(400).json({ message: e.message || 'Error al eliminar categoría' })
  }
})

export default router