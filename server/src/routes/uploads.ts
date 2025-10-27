import { Router } from 'express'
import multer from 'multer'
import fs from 'fs'
import path from 'path'
import { requireAuth, requireAdmin } from '../middleware/auth'
import sharp from 'sharp'

const router = Router()

const uploadDir = path.resolve('uploads')
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}
const thumbsDir = path.join(uploadDir, 'thumbs')
if (!fs.existsSync(thumbsDir)) {
  fs.mkdirSync(thumbsDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname)
    const base = path.basename(file.originalname, ext)
    const safeBase = base.replace(/[^a-zA-Z0-9_-]/g, '') || 'img'
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    cb(null, `${safeBase}-${unique}${ext}`)
  },
})

const imageFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  if (/^image\//.test(file.mimetype)) cb(null, true)
  else cb(new Error('Solo se permiten archivos de imagen'))
}

const upload = multer({ storage, fileFilter: imageFilter, limits: { fileSize: 5 * 1024 * 1024, files: 12 } })

router.post('/images', requireAuth, requireAdmin, upload.array('images', 12), async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || []
  const baseUrl = `${req.protocol}://${req.get('host')}`
  const MAX_DIM = 4096
  const accepted: string[] = []
  const rejected: { filename: string; reason: string }[] = []

  for (const f of files) {
    try {
      const meta = await sharp(f.path).metadata()
      const w = meta.width || 0
      const h = meta.height || 0
      if (w > MAX_DIM || h > MAX_DIM) {
        fs.unlinkSync(f.path)
        rejected.push({ filename: f.filename, reason: `Dimensiones exceden ${MAX_DIM}x${MAX_DIM}` })
        continue
      }
      // Validación adicional: formatos soportados por sharp
      const fmt = (meta.format || '').toLowerCase()
      if (!['jpeg', 'jpg', 'png', 'webp', 'gif'].includes(fmt)) {
        fs.unlinkSync(f.path)
        rejected.push({ filename: f.filename, reason: 'Formato no soportado' })
        continue
      }
      // Generar miniatura cuadrada para listados (256x256, cover)
      try {
        const thumbPath = path.join(thumbsDir, `${f.filename}.jpg`)
        await sharp(f.path)
          .resize(256, 256, { fit: 'cover', position: 'centre' })
          .jpeg({ quality: 80 })
          .toFile(thumbPath)
      } catch (e) {
        // Si falla la miniatura, no bloquea la subida
      }
      accepted.push(f.filename)
    } catch (e: any) {
      try { fs.unlinkSync(f.path) } catch {}
      rejected.push({ filename: f.filename, reason: e?.message || 'Archivo inválido' })
    }
  }

  const urls = accepted.map(name => `${baseUrl}/uploads/${name}`)
  if (rejected.length && !urls.length) {
    return res.status(400).json({ message: 'Algunas imágenes no cumplen las validaciones', rejected })
  }
  return res.json({ urls, rejected })
})

router.get('/images', requireAuth, requireAdmin, (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const pageSize = Math.max(1, Math.min(100, Number(req.query.pageSize) || 24))
    const q = (req.query.q as string | undefined)?.toLowerCase()
    let files = fs.readdirSync(uploadDir)
      .filter(name => /\.(png|jpe?g|webp|gif)$/i.test(name))
      .map((name) => {
        const full = path.join(uploadDir, name)
        const stat = fs.statSync(full)
        const thumbCandidate = path.join(thumbsDir, `${name}.jpg`)
        const thumbUrl = fs.existsSync(thumbCandidate) ? `/uploads/thumbs/${name}.jpg` : `/uploads/${name}`
        return {
          filename: name,
          url: `/uploads/${name}`,
          thumbUrl,
          size: stat.size,
          createdAt: stat.mtimeMs,
        }
      })
      .sort((a, b) => b.createdAt - a.createdAt)

    if (q) files = files.filter(f => f.filename.toLowerCase().includes(q))

    const total = files.length
    const start = (page - 1) * pageSize
    const end = start + pageSize
    const slice = files.slice(start, end)
    res.setHeader('x-total-count', String(total))
    res.json(slice)
  } catch (e: any) {
    res.status(500).json({ message: e.message || 'No se pudieron listar las imágenes' })
  }
})

router.delete('/images/:filename', requireAuth, requireAdmin, (req, res) => {
  const { filename } = req.params
  const safe = path.basename(filename)
  const filePath = path.join(uploadDir, safe)
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
    return res.json({ ok: true })
  } catch (e: any) {
    return res.status(500).json({ message: e.message || 'No se pudo borrar la imagen' })
  }
})

export default router