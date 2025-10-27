import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export type JwtPayload = { id: number; role: 'CLIENT' | 'ADMIN' }

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ message: 'No autorizado' })
  const token = header.slice(7)
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as JwtPayload
    ;(req as any).user = payload
    next()
  } catch {
    return res.status(401).json({ message: 'Token inválido' })
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user as JwtPayload | undefined
  if (!user) return res.status(401).json({ message: 'No autorizado' })
  if (user.role !== 'ADMIN') return res.status(403).json({ message: 'Requiere rol ADMIN' })
  next()
}