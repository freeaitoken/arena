import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Minus, Plus, Search, ShoppingBag, Sparkles, Trash2, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { formatPrice, products } from '../data/products'
import { useStore } from '../context/StoreContext'

export function CartDrawer() {
  const { cartOpen, setCartOpen, cart, subtotal, updateQuantity, removeFromCart } = useStore()
  const navigate = useNavigate()
  useEffect(() => {
    if (cartOpen) document.body.classList.add('no-scroll')
    else document.body.classList.remove('no-scroll')
    return () => document.body.classList.remove('no-scroll')
  }, [cartOpen])

  return <AnimatePresence>
    {cartOpen && <>
      <motion.div className="drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCartOpen(false)} />
      <motion.aside className="cart-drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 240 }} aria-label="Shopping bag">
        <div className="drawer-header">
          <div><p className="eyebrow">Your considered edit</p><h2>Shopping bag <small>({cart.length})</small></h2></div>
          <button className="icon-button outlined" onClick={() => setCartOpen(false)}><X size={18} /></button>
        </div>
        {cart.length === 0 ? (
          <div className="empty-cart"><div className="empty-cart-orb"><ShoppingBag /></div><h3>Your bag is waiting</h3><p>Explore clinically considered formulas for your daily ritual.</p><button className="button button-dark" onClick={() => { setCartOpen(false); navigate('/shop') }}>Discover the collection</button></div>
        ) : <>
          <div className="cart-items">
            <div className="shipping-progress"><span><Sparkles size={13} /> Complimentary shipping unlocked</span><div><i /></div></div>
            {cart.map(({ product, quantity }) => (
              <motion.article layout className="cart-item" key={product.id}>
                <img src={product.image} alt={product.name} />
                <div className="cart-item-info">
                  <div><p className="product-category">{product.category} · {product.size}</p><h3>{product.name}</h3><p>{formatPrice(product.price)}</p></div>
                  <div className="cart-item-bottom"><div className="quantity-control small"><button onClick={() => updateQuantity(product.id, quantity - 1)} aria-label="Decrease quantity"><Minus size={13} /></button><span>{quantity}</span><button onClick={() => updateQuantity(product.id, quantity + 1)} aria-label="Increase quantity"><Plus size={13} /></button></div><button className="remove-item" onClick={() => removeFromCart(product.id)}><Trash2 size={14} /> Remove</button></div>
                </div>
              </motion.article>
            ))}
          </div>
          <div className="cart-summary">
            <button className="coupon-row"><span>Have a ritual code?</span><Plus size={15} /></button>
            <div className="summary-line"><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
            <div className="summary-line muted"><span>Shipping</span><span>Complimentary</span></div>
            <p className="tax-note">Taxes calculated at checkout. Complimentary gift wrapping included.</p>
            <button className="button button-dark button-full" onClick={() => { setCartOpen(false); navigate('/checkout') }}>Secure checkout <ArrowRight size={16} /></button>
            <div className="payment-marks"><span>UPI</span><span>VISA</span><span>Mastercard</span><span>Razorpay</span></div>
          </div>
        </>}
      </motion.aside>
    </>}
  </AnimatePresence>
}

export function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useStore()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const results = useMemo(() => query.trim() ? products.filter((p) => `${p.name} ${p.category} ${p.ingredients.join(' ')}`.toLowerCase().includes(query.toLowerCase())).slice(0, 4) : products.slice(0, 3), [query])
  function go(id: string) { setSearchOpen(false); setQuery(''); navigate(`/product/${id}`) }
  return <AnimatePresence>
    {searchOpen && <motion.div className="search-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button className="search-close icon-button" onClick={() => setSearchOpen(false)}><X /></button>
      <motion.div className="search-inner" initial={{ y: 20 }} animate={{ y: 0 }}>
        <p className="eyebrow">Find your formula</p>
        <div className="search-input-wrap"><Search size={28} strokeWidth={1.2} /><input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products, ingredients, concerns…" /></div>
        <p className="search-hint">{query ? `${results.length} thoughtful match${results.length === 1 ? '' : 'es'}` : 'Popular right now'}</p>
        <div className="search-results">
          {results.map((product) => <button key={product.id} onClick={() => go(product.id)}><img src={product.image} alt="" /><span><small>{product.category}</small><strong>{product.name}</strong><em>{formatPrice(product.price)}</em></span><ArrowRight /></button>)}
          {query && results.length === 0 && <div className="no-results"><p>No exact matches. Try “hydration”, “serum”, or “oat”.</p></div>}
        </div>
      </motion.div>
    </motion.div>}
  </AnimatePresence>
}

export function Toasts() {
  const { toasts } = useStore()
  return <div className="toast-stack" aria-live="polite">{toasts.map((toast) => <motion.div className="toast" key={toast.id} initial={{ opacity: 0, y: 12, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}><span><Check size={13} /></span>{toast.message}</motion.div>)}</div>
}
