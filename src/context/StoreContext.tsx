import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { products, type Product } from '../data/products'
import { authApi, commerceApi } from '../services/api'

const demoMode = import.meta.env.VITE_DEMO_MODE !== 'false'

export type User = { name: string; email: string; verified: boolean }
export type CartItem = { product: Product; quantity: number; giftWrap?: boolean }
type AuthMode = 'login' | 'register' | 'forgot'
type Toast = { id: number; message: string; kind?: 'success' | 'info' }

type StoreContextValue = {
  user: User | null
  cart: CartItem[]
  wishlist: string[]
  cartOpen: boolean
  authOpen: boolean
  authMode: AuthMode
  searchOpen: boolean
  toasts: Toast[]
  login: (email: string, name?: string) => void
  logout: () => void
  openAuth: (mode?: AuthMode) => void
  closeAuth: () => void
  setAuthMode: (mode: AuthMode) => void
  setCartOpen: (open: boolean) => void
  setSearchOpen: (open: boolean) => void
  addToCart: (product: Product, quantity?: number, open?: boolean) => boolean
  updateQuantity: (id: string, quantity: number) => void
  removeFromCart: (id: string) => void
  clearCart: () => void
  toggleWishlist: (product: Product) => boolean
  notify: (message: string, kind?: 'success' | 'info') => void
  cartCount: number
  subtotal: number
}

const StoreContext = createContext<StoreContextValue | null>(null)

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => demoMode ? readStorage('rr-user', null) : null)
  const [cart, setCart] = useState<CartItem[]>(() => demoMode ? readStorage('rr-cart', []) : [])
  const [wishlist, setWishlist] = useState<string[]>(() => demoMode ? readStorage('rr-wishlist', []) : [])
  const [cartOpen, setCartOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [searchOpen, setSearchOpen] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    if (!demoMode) void authApi.me().then(({ user: sessionUser }) => setUser({ name: sessionUser.name, email: sessionUser.email, verified: sessionUser.verified })).catch(() => setUser(null))
  }, [])
  useEffect(() => { if (demoMode) localStorage.setItem('rr-user', JSON.stringify(user)) }, [user])
  useEffect(() => { if (demoMode) localStorage.setItem('rr-cart', JSON.stringify(cart)) }, [cart])
  useEffect(() => { if (demoMode) localStorage.setItem('rr-wishlist', JSON.stringify(wishlist)) }, [wishlist])
  useEffect(() => {
    if (demoMode || !user) return
    void Promise.all([commerceApi.cart(), commerceApi.wishlist()]).then(([remoteCart, remoteWishlist]) => {
      setCart(remoteCart.items.flatMap((item) => { const product = products.find((candidate) => candidate.id === item.slug); return product ? [{ product, quantity: item.quantity, giftWrap: item.gift_wrap }] : [] }))
      setWishlist(remoteWishlist.products.map((product) => product.slug))
    }).catch(() => undefined)
  }, [user])

  const notify = useCallback((message: string, kind: 'success' | 'info' = 'success') => {
    const id = Date.now()
    setToasts((current) => [...current, { id, message, kind }])
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3400)
  }, [])

  const openAuth = useCallback((mode: AuthMode = 'login') => {
    setAuthMode(mode)
    setAuthOpen(true)
  }, [])

  const login = useCallback((email: string, name?: string) => {
    const inferred = name?.trim() || email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    setUser({ email, name: inferred, verified: true })
    setAuthOpen(false)
    notify(`Welcome${name ? '' : ' back'}, ${inferred.split(' ')[0]}`, 'success')
  }, [notify])

  const logout = useCallback(() => {
    if (!demoMode) void authApi.logout().catch(() => undefined)
    setUser(null)
    setCart([])
    setWishlist([])
    notify('You have been signed out', 'info')
  }, [notify])

  const requireAuth = useCallback(() => {
    if (!user) {
      openAuth('login')
      return false
    }
    return true
  }, [openAuth, user])

  const addToCart = useCallback((product: Product, quantity = 1, open = true) => {
    if (!requireAuth()) return false
    const nextQuantity = Math.min((cart.find((item) => item.product.id === product.id)?.quantity || 0) + quantity, product.stock)
    if (!demoMode) void commerceApi.setCartItem(product.id, nextQuantity).catch(() => notify('Cart sync will retry when you’re online', 'info'))
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id)
      return existing
        ? current.map((item) => item.product.id === product.id ? { ...item, quantity: Math.min(item.quantity + quantity, product.stock) } : item)
        : [...current, { product, quantity }]
    })
    notify(`${product.name} added to your ritual`)
    if (open) window.setTimeout(() => setCartOpen(true), 220)
    return true
  }, [cart, notify, requireAuth])

  const updateQuantity = useCallback((id: string, quantity: number) => {
    if (!demoMode) void (quantity <= 0 ? commerceApi.removeCartItem(id) : commerceApi.setCartItem(id, quantity)).catch(() => undefined)
    if (quantity <= 0) setCart((current) => current.filter((item) => item.product.id !== id))
    else setCart((current) => current.map((item) => item.product.id === id ? { ...item, quantity: Math.min(quantity, item.product.stock) } : item))
  }, [])

  const removeFromCart = useCallback((id: string) => {
    if (!demoMode) void commerceApi.removeCartItem(id).catch(() => undefined)
    setCart((current) => current.filter((item) => item.product.id !== id))
  }, [])

  const clearCart = useCallback(() => {
    if (!demoMode) void commerceApi.clearCart().catch(() => undefined)
    setCart([])
  }, [])

  const toggleWishlist = useCallback((product: Product) => {
    if (!requireAuth()) return false
    setWishlist((current) => {
      const removing = current.includes(product.id)
      if (!demoMode) void (removing ? commerceApi.removeWishlist(product.id) : commerceApi.saveWishlist(product.id)).catch(() => undefined)
      notify(removing ? 'Removed from your wishlist' : 'Saved to your wishlist', 'info')
      return removing ? current.filter((id) => id !== product.id) : [...current, product.id]
    })
    return true
  }, [notify, requireAuth])

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0)

  const value = useMemo(() => ({
    user, cart, wishlist, cartOpen, authOpen, authMode, searchOpen, toasts,
    login, logout, openAuth, closeAuth: () => setAuthOpen(false), setAuthMode,
    setCartOpen, setSearchOpen, addToCart, updateQuantity, removeFromCart, clearCart,
    toggleWishlist, notify, cartCount, subtotal,
  }), [user, cart, wishlist, cartOpen, authOpen, authMode, searchOpen, toasts, login, logout, openAuth, addToCart, updateQuantity, removeFromCart, clearCart, toggleWishlist, notify, cartCount, subtotal])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used within StoreProvider')
  return context
}
