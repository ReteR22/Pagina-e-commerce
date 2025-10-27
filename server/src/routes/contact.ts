import { Router } from 'express'

const router = Router()

router.post('/', async (req, res) => {
  const { name, email, message } = req.body as { name: string; email: string; message: string }
  if (!name || !email || !message) return res.status(400).json({ message: 'Faltan campos' })
  // Aquí se podría integrar un servicio de email/CRM
  console.log('Contacto recibido', { name, email, message })
  res.json({ ok: true })
})

export default router