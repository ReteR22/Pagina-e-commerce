import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product } from '../types'

export type CartItem = { product: Product; quantity: number }

type CartState = {
  items: CartItem[]
  addItem: (product: Product, qty?: number) => void
  removeItem: (productId: number) => void
  clear: () => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (product, qty = 1) => {
        const existing = get().items.find(i => i.product.id === product.id)
        if (existing) {
          set({
            items: get().items.map(i =>
              i.product.id === product.id ? { ...i, quantity: i.quantity + qty } : i
            ),
          })
        } else {
          set({ items: [...get().items, { product, quantity: qty }] })
        }
      },
      removeItem: (productId) => set({ items: get().items.filter(i => i.product.id !== productId) }),
      clear: () => set({ items: [] }),
    }),
    { name: 'cart' }
  )
)