import { Heart, Plus, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import type { Product } from '../data/products'
import { formatPrice } from '../data/products'
import { useStore } from '../context/StoreContext'

export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { wishlist, toggleWishlist, addToCart } = useStore()
  const saved = wishlist.includes(product.id)
  return (
    <motion.article className="product-card" initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .1 }} transition={{ delay: (index % 4) * .07, duration: .55 }}>
      <div className="product-card-media">
        <Link to={`/product/${product.id}`} aria-label={`View ${product.name}`}>
          <img className="product-primary" src={product.image} alt={product.name} loading="lazy" />
          {product.hoverImage && <img className="product-hover" src={product.hoverImage} alt="" loading="lazy" />}
        </Link>
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <button className={`wishlist-button ${saved ? 'saved' : ''}`} onClick={() => toggleWishlist(product)} aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}><Heart size={17} fill={saved ? 'currentColor' : 'none'} /></button>
        <button className="quick-add" onClick={() => addToCart(product)}><Plus size={16} /> Quick add</button>
      </div>
      <div className="product-card-details">
        <div className="product-meta"><span>{product.category} · {product.size}</span><span className="rating"><Star size={11} fill="currentColor" /> {product.rating}</span></div>
        <Link to={`/product/${product.id}`}><h3>{product.name}</h3></Link>
        <p>{product.subtitle}</p>
        <div className="product-price"><strong>{formatPrice(product.price)}</strong>{product.compareAt && <del>{formatPrice(product.compareAt)}</del>}</div>
      </div>
    </motion.article>
  )
}
