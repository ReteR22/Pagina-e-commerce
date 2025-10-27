import 'dotenv/config'
import express from 'express'
import path from 'path'
import cors from 'cors'
import { prisma } from './prisma'
import authRouter from './routes/auth'
import productsRouter from './routes/products'
import ordersRouter from './routes/orders'
import adminRouter from './routes/admin'
import contactRouter from './routes/contact'
import categoriesRouter from './routes/categories'
import uploadsRouter from './routes/uploads'

const app = express()

app.use(express.json())
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }))

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api/auth', authRouter)
app.use('/api/products', productsRouter)
app.use('/api/orders', ordersRouter)
app.use('/api/admin', adminRouter)
app.use('/api/contact', contactRouter)
app.use('/api/categories', categoriesRouter)
app.use('/api/uploads', uploadsRouter)

// Serve uploaded files statically
app.use('/uploads', express.static(path.resolve('uploads')))

const port = Number(process.env.PORT || 4000)
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`)
})