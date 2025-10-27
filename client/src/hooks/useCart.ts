import { useCartStore, type CartItem } from '../store/cart'

export function useCart() {
  const items = useCartStore(s => s.items)
  const addItem = useCartStore(s => s.addItem)
  const removeItem = useCartStore(s => s.removeItem)
  const clear = useCartStore(s => s.clear)
  const total = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0)
  return { items, addItem, removeItem, clear, total }
}

export type { CartItem }