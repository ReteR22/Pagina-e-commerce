import { Router } from 'express'
import { prisma } from '../prisma'
import { requireAuth, requireAdmin } from '../middleware/auth'

const router = Router()

router.get('/settings', async (_req, res) => {
  const settings = await prisma.adminSettings.findFirst()
  res.json(settings || null)
})

router.put('/settings', requireAuth, requireAdmin, async (req, res) => {
  const { primaryColor, secondaryColor, logoUrl, darkModeDefault, enabledSections } = req.body as any
  const existing = await prisma.adminSettings.findFirst()
  let result
  if (!existing) {
    result = await prisma.adminSettings.create({
      data: { primaryColor, secondaryColor, logoUrl, darkModeDefault, enabledSections: JSON.stringify(enabledSections || []) },
    })
  } else {
    result = await prisma.adminSettings.update({
      where: { id: existing.id },
      data: { primaryColor, secondaryColor, logoUrl, darkModeDefault, enabledSections: JSON.stringify(enabledSections || []) },
    })
  }
  res.json(result)
})

export default router