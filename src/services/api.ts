const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

let csrfToken: string | null = null
let refreshPromise: Promise<void> | null = null

async function getCsrf() {
  if (csrfToken) return csrfToken
  const response = await fetch(`${API_URL}/csrf`, { credentials: 'include' })
  if (!response.ok) throw new Error('Unable to establish a secure session')
  csrfToken = (await response.json()).token
  return csrfToken!
}

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = getCsrf()
      .then((csrf) => fetch(`${API_URL}/auth/refresh`, { method: 'POST', credentials: 'include', headers: { 'x-csrf-token': csrf } }))
      .then((response) => { if (!response.ok) throw new Error('Session expired') })
      .finally(() => { refreshPromise = null })
  }
  return refreshPromise
}

export class ApiError extends Error {
  status: number
  fields?: unknown
  constructor(message: string, status: number, fields?: unknown) { super(message); this.status = status; this.fields = fields }
}

export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const method = init.method?.toUpperCase() || 'GET'
  const headers = new Headers(init.headers)
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) headers.set('x-csrf-token', await getCsrf())
  if (init.body && !(init.body instanceof FormData)) headers.set('content-type', 'application/json')
  const response = await fetch(`${API_URL}${path}`, { ...init, headers, credentials: 'include' })
  if (response.status === 401 && retry && path !== '/auth/refresh') { await refreshSession(); return api<T>(path, init, false) }
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: 'Request failed' }))
    throw new ApiError(body.error || 'Request failed', response.status, body.fields)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export const authApi = {
  me: () => api<{ user: { id: string; name: string; email: string; role: string; verified: boolean } }>('/auth/me'),
  login: (email: string, password: string, remember = false) => api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password, remember }) }),
  register: (name: string, email: string, password: string) => api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  logout: () => api('/auth/logout', { method: 'POST' }),
  forgotPassword: (email: string) => api('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
}

export const commerceApi = {
  products: (params = '') => api(`/products${params ? `?${params}` : ''}`),
  cart: () => api<{ items: Array<{ slug: string; quantity: number; gift_wrap?: boolean }> }>('/cart'),
  setCartItem: (productId: string, quantity: number) => api(`/cart/items/${productId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
  removeCartItem: (productId: string) => api(`/cart/items/${productId}`, { method: 'DELETE' }),
  clearCart: () => api('/cart', { method: 'DELETE' }),
  wishlist: () => api<{ products: Array<{ slug: string }> }>('/wishlist'),
  saveWishlist: (productId: string) => api(`/wishlist/${productId}`, { method: 'PUT' }),
  removeWishlist: (productId: string) => api(`/wishlist/${productId}`, { method: 'DELETE' }),
  orders: () => api('/orders'),
  placeOrder: (payload: unknown) => api('/orders', { method: 'POST', body: JSON.stringify(payload) }),
}
