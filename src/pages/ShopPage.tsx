import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Filter, Search, SlidersHorizontal, X } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { products, type Product } from '../data/products'

const categories = ['All formulas', 'Serums', 'Moisturisers', 'Cleansers', 'Mists', 'Oils']

export default function ShopPage() {
  const [category, setCategory] = useState('All formulas')
  const [sort, setSort] = useState('Featured')
  const [search, setSearch] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [inStock, setInStock] = useState(false)
  const [compare, setCompare] = useState<Product[]>([])

  const filtered = useMemo(() => {
    let list = products.filter((p) => (category === 'All formulas' || p.category === category) && (!search || `${p.name} ${p.ingredients.join(' ')}`.toLowerCase().includes(search.toLowerCase())) && (!inStock || p.stock > 10))
    if (sort === 'Price: low to high') list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'Price: high to low') list = [...list].sort((a, b) => b.price - a.price)
    if (sort === 'Highest rated') list = [...list].sort((a, b) => b.rating - a.rating)
    if (sort === 'Newest') list = [...list].sort((a, b) => Number(b.badge === 'New') - Number(a.badge === 'New'))
    return list
  }, [category, sort, search, inStock])

  function toggleCompare(product: Product) {
    setCompare((current) => current.some((p) => p.id === product.id) ? current.filter((p) => p.id !== product.id) : current.length < 3 ? [...current, product] : current)
  }

  return <div className="shop-page page-top-space">
    <section className="shop-hero">
      <motion.p className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>The complete collection</motion.p>
      <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>Skincare, <em>made clear.</em></motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .15 }}>Purposeful formulas for every chapter of your skin.</motion.p>
    </section>
    <section className="shop-categories">
      {categories.map((item) => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}
    </section>
    <section className="shop-toolbar section-pad-x">
      <div className="shop-search"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the collection" /></div>
      <span className="result-count">{filtered.length} formulas</span>
      <button className="filter-button" onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={15} /> Filters {inStock && <b>1</b>}</button>
      <label className="sort-select">Sort by <select value={sort} onChange={(e) => setSort(e.target.value)}><option>Featured</option><option>Newest</option><option>Highest rated</option><option>Price: low to high</option><option>Price: high to low</option></select><ChevronDown size={14} /></label>
    </section>

    <AnimatePresence>
      {filtersOpen && <motion.section className="filter-panel section-pad-x" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
        <div><span className="filter-label">Skin concern</span><button>Dehydration</button><button>Sensitivity</button><button>Fine lines</button><button>Congestion</button></div>
        <div><span className="filter-label">Formula values</span><button>Fragrance free</button><button>Vegan</button><button>Pregnancy considered</button></div>
        <label className="check-field"><input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /><span><Check size={11} /></span>Ready to ship</label>
        <button className="clear-filter" onClick={() => setInStock(false)}>Clear all</button>
      </motion.section>}
    </AnimatePresence>

    <section className="shop-results section-pad-x">
      {filtered.length ? <div className="product-grid shop-product-grid">
        {filtered.map((product, index) => <div key={product.id} className="shop-product-wrap"><ProductCard product={product} index={index} /><button className={`compare-check ${compare.some((p) => p.id === product.id) ? 'active' : ''}`} onClick={() => toggleCompare(product)}><span>{compare.some((p) => p.id === product.id) && <Check size={10} />}</span> Compare</button></div>)}
      </div> : <div className="no-shop-results"><Filter /><h2>No formulas found</h2><p>Try another category or clear your filters.</p><button className="button button-dark" onClick={() => { setSearch(''); setCategory('All formulas'); setInStock(false) }}>View all formulas</button></div>}
    </section>

    <AnimatePresence>
      {compare.length > 0 && <motion.div className="compare-bar" initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }}>
        <div><span>Compare formulas</span>{compare.map((product) => <div className="compare-mini" key={product.id}><img src={product.image} alt="" /><small>{product.name}</small><button onClick={() => toggleCompare(product)}><X size={12} /></button></div>)}</div>
        <button className="button button-ivory" disabled={compare.length < 2}>Compare {compare.length > 1 ? `${compare.length} products` : '(select 1 more)'}</button>
      </motion.div>}
    </AnimatePresence>
  </div>
}
