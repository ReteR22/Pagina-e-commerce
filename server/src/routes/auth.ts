import { Router } from 'express'
import { prisma } from '../prisma'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { requireAuth } from '../middleware/auth'

const router = Router()

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body as { name: string; email: string; password: string }
  if (!name || !email || !password) return res.status(400).json({ message: 'Faltan campos' })
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) return res.status(400).json({ message: 'Email ya registrado' })
  const hashed = await bcrypt.hash(password, 10)
  await prisma.user.create({ data: { name, email, password: hashed } })
  res.json({ ok: true })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body as { email: string; password: string }
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) return res.status(400).json({ message: 'Credenciales inválidas' })
  const valid = await bcrypt.compare(password, user.password)
  if (!valid) return res.status(400).json({ message: 'Credenciales inválidas' })
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET as string, { expiresIn: '7d' })
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt } })
})

router.get('/me', requireAuth, async (req, res) => {
  const authUser = (req as any).user as { id: number }
  const user = await prisma.user.findUnique({ where: { id: authUser.id } })
  if (!user) return res.status(404).json({ message: 'Usuario no encontrado' })
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt })
})

export default router