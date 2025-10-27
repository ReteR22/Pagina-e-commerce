import { Router } from 'express'
import { prisma } from '../prisma'
import { requireAuth, requireAdmin } from '../middleware/auth'

const router = Router()

// Create order
router.post('/', requireAuth, async (req, res) => {
  const user = (req as any).user as { id: number }
  const { items } = req.body as { items: { productId: number; quantity: number; price: number }[] }
  if (!items?.length) return res.status(400).json({ message: 'Sin items' })
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const order = await prisma.order.create({
    data: {
      userId: user.id,
      total,
      items: { create: items.map(i => ({ productId: i.productId, quantity: i.quantity, price: i.price })) },
    },
    include: { items: true },
  })
  res.json(order)
})

// Admin: list orders
router.get('/', requireAuth, requireAdmin, async (_req, res) => {
  const orders = await prisma.order.findMany({ include: { items: true, user: true }, orderBy: { createdAt: 'desc' } })
  res.json(orders)
})

export default router