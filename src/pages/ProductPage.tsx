import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDown, ArrowLeft, ArrowRight, Check, ChevronDown, Clock3, Heart, Leaf, Minus, PackageCheck, Play, Plus, Rotate3D, ShieldCheck, Star, Truck } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { formatPrice, products } from '../data/products'
import { useStore } from '../context/StoreContext'

export default function ProductPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const product = products.find((item) => item.id === id) || products[0]
  const { addToCart, toggleWishlist, wishlist } = useStore()
  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const [spin, setSpin] = useState(false)
  const [tab, setTab] = useState('Why it works')
  const [faq, setFaq] = useState<number | null>(0)
  const [pairSerum, setPairSerum] = useState(true)
  const saved = wishlist.includes(product.id)

  useEffect(() => {
    const viewed: string[] = JSON.parse(localStorage.getItem('rr-recent') || '[]')
    localStorage.setItem('rr-recent', JSON.stringify([product.id, ...viewed.filter((item) => item !== product.id)].slice(0, 6)))
  }, [product.id])

  const gallery = useMemo(() => [product.image, product.hoverImage || product.image, '/images/ingredients-editorial.jpg'], [product])
  const related = products.filter((item) => item.id !== product.id).slice(0, 4)
  const companion = product.id === 'cloud-restoration-cream' ? products[0] : products[1]

  function buyNow() {
    if (addToCart(product, quantity, false)) navigate('/checkout')
  }

  return <div className="product-page page-top-space">
    <button className="product-back" onClick={() => navigate('/shop')}><ArrowLeft size={15} /> All formulas</button>
    <section className="product-detail">
      <div className="product-gallery">
        <div className="gallery-thumbs">{gallery.map((image, index) => <button key={index} className={activeImage === index ? 'active' : ''} onClick={() => { setActiveImage(index); setSpin(false) }}><img src={image} alt="" /></button>)}</div>
        <div className="gallery-main">
          <AnimatePresence mode="wait"><motion.img key={activeImage} className={spin ? 'is-spinning' : ''} src={gallery[activeImage]} alt={`${product.name} view ${activeImage + 1}`} initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} /></AnimatePresence>
          <div className="gallery-actions"><button onClick={() => setSpin(!spin)} className={spin ? 'active' : ''}><Rotate3D size={16} /> {spin ? 'Stop rotation' : '360° view'}</button><button><Play size={14} fill="currentColor" /> Watch texture</button></div>
          <span className="gallery-count">0{activeImage + 1} / 0{gallery.length}</span>
        </div>
      </div>

      <div className="product-info">
        <div className="product-info-top"><p className="eyebrow">{product.category} · {product.size}</p><button className={`product-heart ${saved ? 'saved' : ''}`} onClick={() => toggleWishlist(product)}><Heart size={19} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}</button></div>
        <h1>{product.name}</h1>
        <p className="product-subtitle">{product.subtitle}</p>
        <div className="product-rating"><span><Star size={13} fill="currentColor" /><Star size={13} fill="currentColor" /><Star size={13} fill="currentColor" /><Star size={13} fill="currentColor" /><Star size={13} fill="currentColor" /></span><a href="#reviews">{product.rating} · {product.reviews} verified reviews</a></div>
        <div className="detail-price"><strong>{formatPrice(product.price)}</strong>{product.compareAt && <del>{formatPrice(product.compareAt)}</del>}<span>Inclusive of all taxes</span></div>
        <p className="detail-description">{product.description}</p>
        <div className="clinical-note"><span><Leaf size={17} /></span><p><small>THE REAL RESULT</small>{product.benefit}</p></div>
        <div className="stock-row"><span className={`stock-dot ${product.stock < 10 ? 'low' : ''}`} />{product.stock < 10 ? `Only ${product.stock} left from this batch` : 'In stock · Ready to dispatch'}<span><Clock3 size={13} /> Order within 4h 12m</span></div>
        <div className="purchase-row"><div className="quantity-control"><button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease"><Minus size={15} /></button><span>{quantity}</span><button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))} aria-label="Increase"><Plus size={15} /></button></div><button className="button button-dark add-detail" onClick={() => addToCart(product, quantity)}>Add to bag · {formatPrice(product.price * quantity)}</button></div>
        <button className="buy-now-button" onClick={buyNow}>Buy now with secure checkout <ArrowRight size={15} /></button>
        <div className="delivery-benefits"><div><Truck /><span><strong>Complimentary delivery</strong>Arrives 18–20 July</span></div><div><PackageCheck /><span><strong>Easy, considered returns</strong>Within 14 days</span></div><div><ShieldCheck /><span><strong>Authenticity guaranteed</strong>Made in small batches</span></div></div>
        <div className="detail-accordions">
          {[
            ['Full ingredients', product.ingredients.join(' · ') + '. See our ingredient glossary for origins and efficacy data.'],
            ['How to use', 'Warm 2–3 drops between fingertips. Press onto clean, slightly damp skin morning and evening. Follow with moisturiser.'],
            ['Traceability', 'Formulated and filled in small batches in our GMP-certified botanical lab in India. Cruelty-free and vegan.'],
          ].map(([title, content], index) => <details key={title} open={index === 0}><summary>{title}<Plus size={15} /></summary><p>{content}</p></details>)}
        </div>
      </div>
    </section>

    <section className="formula-story section-pad">
      <div className="formula-tabs">{['Why it works', 'The experience', 'Clinical notes'].map((item) => <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{item}</button>)}</div>
      <AnimatePresence mode="wait"><motion.div className="formula-tab-content" key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
        <p className="section-number">FORMULA NOTE · 01</p>
        <h2>{tab === 'Why it works' ? <>Four intelligent actives.<br /><em>One harmonious formula.</em></> : tab === 'The experience' ? <>Weightless by design.<br /><em>Memorable by feeling.</em></> : <>Measured thoughtfully.<br /><em>Proven on real skin.</em></>}</h2>
        <p>{tab === 'Why it works' ? 'Each active meets a different skin need. Together, they create a resilient system that supports renewal without overwhelming sensitive skin.' : tab === 'The experience' ? 'A fresh, silken texture that disappears into skin. No artificial fragrance—only the quiet, natural character of the formula.' : 'Independent instrumental assessment and consumer perception studies over 28 days. Tested on diverse skin tones and sensitive skin.'}</p>
        <div className="active-grid">{product.ingredients.map((ingredient, index) => <div key={ingredient}><span>0{index + 1}</span><h3>{ingredient}</h3><p>{['Renews without irritation', 'Calms visible stress', 'Protects against dehydration', 'Replenishes deep moisture'][index] || 'Supports skin balance'}</p></div>)}</div>
      </motion.div></AnimatePresence>
    </section>

    <section className="pairing-section">
      <div className="pairing-copy"><p className="eyebrow">Better together</p><h2>Complete your<br /><em>renewal ritual.</em></h2><p>Layer complementary formulas to support your skin at every step.</p></div>
      <div className="pairing-products">
        <label className="pair-product"><input type="checkbox" checked readOnly /><span className="pair-check"><Check /></span><img src={product.image} alt={product.name} /><div><small>Your selection</small><h3>{product.name}</h3><p>{formatPrice(product.price)}</p></div></label>
        <span className="pair-plus"><Plus /></span>
        <label className="pair-product"><input type="checkbox" checked={pairSerum} onChange={(e) => setPairSerum(e.target.checked)} /><span className="pair-check"><Check /></span><img src={companion.image} alt={companion.name} /><div><small>Recommended next step</small><h3>{companion.name}</h3><p>{formatPrice(companion.price)}</p></div></label>
      </div>
      <div className="pair-total"><span>{pairSerum ? '2 formulas' : '1 formula'}</span><strong>{formatPrice(product.price + (pairSerum ? companion.price : 0))}</strong><button className="button button-dark" onClick={() => { addToCart(product, 1, false); if (pairSerum) addToCart(companion, 1) }}>Add ritual to bag <ArrowRight size={15} /></button></div>
    </section>

    <section className="reviews-section section-pad" id="reviews">
      <div className="reviews-summary"><p className="eyebrow">Real skin, real stories</p><h2>Loved in the <em>ritual.</em></h2><div className="big-rating"><strong>{product.rating}</strong><span>★★★★★<small>Based on {product.reviews} verified reviews</small></span></div><div className="rating-bars">{[5,4,3,2,1].map((num) => <div key={num}><span>{num}</span><div><i style={{ width: `${num === 5 ? 88 : num === 4 ? 10 : 2}%` }} /></div><small>{num === 5 ? Math.floor(product.reviews * .88) : num === 4 ? Math.floor(product.reviews * .1) : num === 3 ? 2 : 0}</small></div>)}</div></div>
      <div className="featured-review"><div className="review-top"><span>★★★★★</span><small><Check /> Verified purchase</small></div><blockquote>“A visible difference, but more importantly, my skin feels calm. The texture is beautiful and it layers perfectly under sunscreen.”</blockquote><div className="review-author"><strong>Rhea M.</strong><span>Sensitive · Combination</span><small>2 weeks ago</small></div><div className="review-tags"><span>Feels: Silky</span><span>Result: Calmer skin</span><span>Would recommend: Yes</span></div><button>Read all {product.reviews} reviews <ArrowDown size={14} /></button></div>
    </section>

    <section className="faq-section section-pad">
      <div><p className="eyebrow">Common questions</p><h2>Ask us <em>anything.</em></h2><p>Still curious? Our care concierge is here to help.</p><a href="mailto:care@rareandreal.com" className="text-link">Speak with us <ArrowRight size={14} /></a></div>
      <div className="faq-list">{[
        ['Is this suitable for sensitive skin?', 'Yes. The formula is dermatologist tested on sensitive skin and contains no artificial fragrance, drying alcohol or essential oils. As with every new active, patch testing is encouraged.'],
        ['Can I use this during pregnancy?', 'The core formula is pregnancy considered. If you are under medical care, we always recommend sharing the full ingredient list with your physician.'],
        ['How long before I see results?', 'Most people report immediate hydration and comfort. Barrier and texture improvements are typically visible after consistent use for 3–4 weeks.'],
        ['How should I store it?', 'Keep it upright in a cool, dry place away from direct sunlight. The protective glass helps preserve active integrity.'],
      ].map(([question, answer], index) => <div className={`faq-item ${faq === index ? 'open' : ''}`} key={question}><button onClick={() => setFaq(faq === index ? null : index)}><span>0{index + 1}</span>{question}<ChevronDown /></button><AnimatePresence>{faq === index && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>{answer}</motion.p>}</AnimatePresence></div>)}</div>
    </section>

    <section className="related-section section-pad"><div className="section-heading row-heading"><div><p className="eyebrow">Continue exploring</p><h2>More considered <em>formulas.</em></h2></div><button onClick={() => navigate('/shop')} className="text-link">View all formulas <ArrowRight size={14} /></button></div><div className="product-grid">{related.map((item, index) => <ProductCard key={item.id} product={item} index={index} />)}</div></section>
  </div>
}
