import { useRef, useState, type MouseEvent } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Beaker, Check, ChevronLeft, ChevronRight, Leaf, Play, Quote, Rotate3D, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import ProductCard from '../components/ProductCard'
import { products } from '../data/products'

export default function HomePage() {
  const heroRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.17])
  const imageY = useTransform(scrollYProgress, [0, 1], [0, 80])
  const textY = useTransform(scrollYProgress, [0, 1], [0, -55])
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const [testimonial, setTestimonial] = useState(0)

  function handleMove(event: MouseEvent<HTMLElement>) {
    if (window.matchMedia('(pointer: coarse)').matches) return
    const rect = event.currentTarget.getBoundingClientRect()
    setTilt({ x: (event.clientX - rect.left) / rect.width - .5, y: (event.clientY - rect.top) / rect.height - .5 })
  }

  const testimonials = [
    { quote: 'My skin feels like itself again—only calmer, clearer and deeply rested. The serum has become the one step I never skip.', name: 'Ananya S.', meta: 'Verified ritual · 8 weeks' },
    { quote: 'Beautifully tactile, but never just beautiful. The Cloud Cream changed how my reactive skin behaves in dry weather.', name: 'Meera Rao', meta: 'Verified ritual · 12 weeks' },
    { quote: 'The first routine I’ve kept because every formula feels intuitive. Quiet luxury with genuinely thoughtful science.', name: 'Sana K.', meta: 'Verified ritual · 5 weeks' },
  ]

  return <div className="home-page">
    <section className="hero" ref={heroRef} onMouseMove={handleMove} onMouseLeave={() => setTilt({ x: 0, y: 0 })}>
      <motion.div className="hero-image" style={{ scale: imageScale, y: imageY, x: tilt.x * -12 }}>
        <img src="/images/hero-botanical.jpg" alt="Verdant Renewal Serum resting among wild chamomile in a sunlit forest" fetchPriority="high" />
      </motion.div>
      <div className="hero-shade" />
      <div className="hero-side-note"><span>01</span><i /><p>BOTANICAL<br />INTELLIGENCE</p></div>
      <motion.div className="hero-content" style={{ y: textY }}>
        <motion.p className="hero-kicker" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .35, duration: .7 }}>New · The Verdant Collection</motion.p>
        <motion.h1 initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .46, duration: .85 }}>
          Rooted in truth.<br /><em>Revealed by nature.</em>
        </motion.h1>
        <motion.p className="hero-copy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .72, duration: .8 }}>High-performance botanical skincare, clinically considered and consciously made for skin that feels wholly itself.</motion.p>
        <motion.div className="hero-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .85 }}>
          <Link className="button button-ivory" to="/shop">Discover the collection <ArrowRight size={16} /></Link>
          <Link className="text-link light" to="/product/verdant-renewal-serum">Meet the serum <ArrowUpRight size={15} /></Link>
        </motion.div>
      </motion.div>
      <motion.div className="hero-product-float" style={{ x: tilt.x * 15, y: tilt.y * 10, rotateY: tilt.x * 6, rotateX: tilt.y * -5 }}>
        <span className="float-index">R&R / 01</span>
        <div><small>Clinically considered</small><strong>42%</strong><p>stronger moisture barrier<br />in 28 days*</p></div>
      </motion.div>
      <a href="#philosophy" className="hero-scroll"><span>Explore slowly</span><ArrowDown size={15} /></a>
      <div className="hero-roundel"><svg viewBox="0 0 100 100"><path id="circlePath" d="M50,50 m-35,0 a35,35 0 1,1 70,0 a35,35 0 1,1 -70,0" fill="none"/><text><textPath href="#circlePath">PURE FORMULAS · REAL RESULTS · </textPath></text></svg><Leaf size={20} /></div>
    </section>

    <section className="proof-strip" aria-label="Our product standards">
      <div><Leaf size={16} /><span>100% ingredient transparency</span></div>
      <div><Beaker size={16} /><span>Clinically considered formulas</span></div>
      <div><Sparkles size={16} /><span>Freshly made in small batches</span></div>
      <div><Check size={16} /><span>Dermatologist tested</span></div>
    </section>

    <section className="philosophy-section section-pad" id="philosophy">
      <motion.p className="section-number" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>01 — OUR PHILOSOPHY</motion.p>
      <motion.h2 initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .7 }}>Your skin doesn’t need <em>more.</em><br />It needs what is <em>real.</em></motion.h2>
      <motion.div className="philosophy-copy" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: .2 }}>
        <p>We pair potent whole-plant extracts with proven actives at skin-respecting concentrations. Every formula earns its place in your ritual.</p>
        <Link to="/#story" className="text-link">Read our philosophy <ArrowRight size={15} /></Link>
      </motion.div>
      <div className="botanical-line" aria-hidden="true"><span>rare</span><Leaf /><span>real</span></div>
    </section>

    <section className="collection-section section-pad">
      <div className="section-heading row-heading">
        <div><p className="eyebrow">The essential edit</p><h2>Formulas with <em>intention.</em></h2></div>
        <div><p>Targeted rituals. Tactile textures.<br />Nothing your skin does not need.</p><Link className="text-link" to="/shop">Shop all formulas <ArrowRight size={15} /></Link></div>
      </div>
      <div className="product-grid home-product-grid">{products.slice(0, 4).map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}</div>
    </section>

    <section className="science-section" id="science">
      <div className="science-image-wrap">
        <motion.img src="/images/ingredients-editorial.jpg" alt="Botanicals and serum extracts arranged on deep green" initial={{ scale: 1.08 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 1.2 }} />
        <button className="image-hotspot hotspot-one"><span>+</span><em>Bakuchiol</em></button>
        <button className="image-hotspot hotspot-two"><span>+</span><em>Centella</em></button>
        <button className="image-hotspot hotspot-three"><span>+</span><em>Ectoin</em></button>
        <div className="science-image-caption"><Rotate3D size={17} /> Hover to discover the formula</div>
      </div>
      <div className="science-content">
        <p className="section-number">02 — BOTANICAL SCIENCE</p>
        <h2>Nature is intelligent.<br /><em>Science helps us listen.</em></h2>
        <p>Our formulas begin with traceable botanicals and end with evidence. We select every ingredient for its skin affinity, stability and ability to work in quiet synergy.</p>
        <div className="ingredient-stats">
          <div><strong>94%</strong><span>naturally derived<br />across our collection</span></div>
          <div><strong>0</strong><span>filler ingredients<br />or artificial fragrance</span></div>
        </div>
        <Link to="/shop" className="button button-outline-light">Explore our ingredients <ArrowRight size={16} /></Link>
      </div>
    </section>

    <section className="ritual-section section-pad" id="ritual">
      <div className="ritual-intro"><p className="section-number">03 — THE DAILY RITUAL</p><h2>Three moments.<br /><em>One quiet transformation.</em></h2><p>Simple enough to become instinct. Intelligent enough to evolve with your skin.</p></div>
      <div className="ritual-composition">
        <motion.div className="ritual-image" initial={{ clipPath: 'inset(0 0 100% 0)' }} whileInView={{ clipPath: 'inset(0 0 0% 0)' }} viewport={{ once: true }} transition={{ duration: 1 }}><img src="/images/ritual-model.jpg" alt="Woman enjoying a mindful skincare ritual" /><button className="play-button"><Play size={16} fill="currentColor" /> Watch the ritual · 01:24</button></motion.div>
        <div className="ritual-steps">
          {[
            ['01', 'Cleanse', 'Release the day', 'Mineral Milk Cleanser'],
            ['02', 'Treat', 'Restore equilibrium', 'Verdant Renewal Serum'],
            ['03', 'Seal', 'Hold what matters', 'Cloud Restoration Cream'],
          ].map(([n, title, copy, product], index) => <motion.div className="ritual-step" key={n} initial={{ opacity: 0, x: 25 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: index * .12 }}><span>{n}</span><div><small>{copy}</small><h3>{title}</h3><p>{product}</p></div><ArrowUpRight /></motion.div>)}
          <Link to="/shop" className="button button-dark">Build your ritual <ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>

    <section className="skin-quiz">
      <div className="quiz-visual"><img src="/images/product-cream.jpg" alt="Cloud Restoration Cream" /><div className="quiz-orbit orbit-one" /><div className="quiz-orbit orbit-two" /></div>
      <div className="quiz-content"><p className="eyebrow">A ritual as individual as you are</p><h2>Let your skin<br /><em>lead the way.</em></h2><p>Answer six thoughtful questions. We’ll curate a complete ritual around your skin, climate and pace of life.</p><div className="quiz-meta"><span>6 questions</span><i /><span>2 minutes</span><i /><span>Personalised results</span></div><Link className="button button-dark" to="/quiz">Begin skin consultation <ArrowRight size={16} /></Link></div>
    </section>

    <section className="testimonial-section section-pad">
      <div className="review-score"><span>LOVED, TRULY</span><div><strong>4.9</strong><p>★★★★★<small>From 680+ verified rituals</small></p></div></div>
      <div className="testimonial-content"><Quote size={28} /><motion.blockquote key={testimonial} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>“{testimonials[testimonial].quote}”</motion.blockquote><div className="testimonial-person"><span>{testimonials[testimonial].name}</span><i /><small>{testimonials[testimonial].meta}</small></div></div>
      <div className="testimonial-controls"><button onClick={() => setTestimonial((testimonial - 1 + testimonials.length) % testimonials.length)}><ChevronLeft /></button><span>0{testimonial + 1} / 0{testimonials.length}</span><button onClick={() => setTestimonial((testimonial + 1) % testimonials.length)}><ChevronRight /></button></div>
    </section>

    <section className="journal-section section-pad" id="journal">
      <div className="section-heading row-heading"><div><p className="eyebrow">The Rare Journal</p><h2>Notes on skin,<br /><em>self & soil.</em></h2></div><Link className="text-link" to="/journal">Enter the journal <ArrowRight size={15} /></Link></div>
      <div className="journal-grid">
        <Link to="/journal/barrier" className="journal-card large"><img src="/images/ritual-model.jpg" alt="" /><div><small>Skin school · 7 min read</small><h3>What your barrier has been trying to tell you</h3><span>Read the note <ArrowUpRight size={14} /></span></div></Link>
        <Link to="/journal/slow-beauty" className="journal-card"><img src="/images/ingredients-editorial.jpg" alt="" /><div><small>Our world · 5 min read</small><h3>The case for slower beauty</h3><span>Read the note <ArrowUpRight size={14} /></span></div></Link>
        <Link to="/journal/bakuchiol" className="journal-card text-card"><div><small>Ingredient notes · 4 min read</small><h3>Bakuchiol:<br />the gentle strength of a seed</h3><p>A closer look at the retinoid alternative that respects sensitive skin.</p><span>Read the note <ArrowUpRight size={14} /></span></div></Link>
      </div>
    </section>
  </div>
}
