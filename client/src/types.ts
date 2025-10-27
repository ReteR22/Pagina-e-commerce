export type Role = 'CLIENT' | 'ADMIN'

export type User = {
  id: number
  name: string
  email: string
  role: Role
  createdAt: string
}

export type Category = {
  id: number
  name: string
  slug: string
}

export type Product = {
  id: number
  title: string
  slug: string
  description: string
  price: number
  images: string[]
  stock: number
  categories: Category[]
  createdAt: string
}

export type OrderItem = {
  id: number
  orderId: number
  productId: number
  quantity: number
  price: number
}

export type Order = {
  id: number
  userId: number
  total: number
  status: string
  createdAt: string
  items: OrderItem[]
}

export type AdminSettings = {
  id: number
  primaryColor: string
  secondaryColor: string
  logoUrl: string | null
  darkModeDefault: boolean
  enabledSections: Record<string, boolean>
}