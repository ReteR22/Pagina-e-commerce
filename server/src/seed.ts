import 'dotenv/config'
import { prisma } from './prisma'
import bcrypt from 'bcryptjs'

async function run() {
  // Categories
  const cat1 = await prisma.category.upsert({
    where: { slug: 'cunas' },
    update: {},
    create: { name: 'Cunas', slug: 'cunas' },
  })
  const cat2 = await prisma.category.upsert({
    where: { slug: 'ajuar' },
    update: {},
    create: { name: 'Ajuar', slug: 'ajuar' },
  })

  // Products
  const products = [
    { title: 'Kit Base Personalizado', slug: 'kit-base-personalizado', description: 'Kit de ajuar personalizado para recién nacido.', price: 29600, stock: 10 },
    { title: 'Sábana para Cuna', slug: 'sabana-para-cuna', description: 'Sábana suave y hipoalergénica.', price: 12300, stock: 20 },
    { title: 'Manta Polar', slug: 'manta-polar', description: 'Manta calentita para bebés.', price: 9800, stock: 15 },
    { title: 'Toalla con Capucha', slug: 'toalla-capucha', description: 'Toalla de algodón con capucha.', price: 11200, stock: 25 },
    { title: 'Babero Bordado', slug: 'babero-bordado', description: 'Babero con bordado personalizado.', price: 4500, stock: 50 },
  ]

  for (const p of products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        title: p.title,
        slug: p.slug,
        description: p.description,
        price: p.price,
        stock: p.stock,
        images: '[]',
        categories: { create: [{ categoryId: cat1.id }, { categoryId: cat2.id }] },
      },
    })
  }

  // Users
  const adminPass = await bcrypt.hash('loko22', 10)
  await prisma.user.upsert({
    where: { email: 'admin@admin.com' },
    update: {},
    create: { name: 'Admin', email: 'admin@admin.com', password: adminPass, role: 'ADMIN' },
  })

  const clientPass = await bcrypt.hash('cliente123', 10)
  await prisma.user.upsert({
    where: { email: 'cliente@demo.com' },
    update: {},
    create: { name: 'Cliente Demo', email: 'cliente@demo.com', password: clientPass, role: 'CLIENT' },
  })

  console.log('Seed completado')
}

run().finally(async () => {
  await prisma.$disconnect()
})