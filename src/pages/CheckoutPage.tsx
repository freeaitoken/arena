import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Banknote, Check, ChevronRight, CreditCard, Gift, LockKeyhole, MapPin, PackageCheck, ShieldCheck, Smartphone, Sparkles, Truck, Wallet } from 'lucide-react'
import { formatPrice } from '../data/products'
import { useStore } from '../context/StoreContext'

export default function CheckoutPage() {
  const { user, openAuth, cart, subtotal, clearCart, notify } = useStore()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [shipping, setShipping] = useState('standard')
  const [payment, setPayment] = useState('upi')
  const [gift, setGift] = useState(false)
  const [coupon, setCoupon] = useState('')
  const [discount, setDiscount] = useState(0)
  const [processing, setProcessing] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const shippingCost = shipping === 'express' ? 199 : 0
  const tax = Math.round(subtotal * .18)
  const total = subtotal + shippingCost + tax - discount

  function continueStep(event?: FormEvent) { event?.preventDefault(); setStep((current) => Math.min(3, current + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  function applyCoupon() { if (coupon.trim().toUpperCase() === 'RITUAL10') { setDiscount(Math.round(subtotal * .1)); notify('RITUAL10 applied · 10% saved') } else notify('Try RITUAL10 for 10% off', 'info') }
  function placeOrder() { setProcessing(true); setTimeout(() => { setProcessing(false); setConfirmed(true); clearCart(); window.scrollTo({ top: 0 }); }, 1400) }

  if (confirmed) return <div className="confirmation-page">
    <Link to="/" className="checkout-brand"><span className="brand-name">RARE <i>&</i> REAL</span><small>BOTANICAL INTELLIGENCE</small></Link>
    <motion.div className="confirmation-content" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}><div className="confirmation-mark"><Check /></div><p className="eyebrow">Order confirmed · RR-240927</p><h1>Your ritual<br /><em>has begun.</em></h1><p>Thank you, {user?.name.split(' ')[0]}. We’re preparing each formula with care. A confirmation has been sent to <strong>{user?.email}</strong>.</p><div className="confirmation-delivery"><Truck /><div><small>Estimated delivery</small><strong>Friday, 18 July</strong><span>Complimentary standard delivery</span></div></div><div className="confirmation-actions"><button className="button button-dark" onClick={() => navigate('/account/orders')}>View your order <ArrowRight size={16} /></button><Link className="text-link" to="/shop">Continue exploring</Link></div></motion.div>
    <div className="confirmation-image"><img src="/images/hero-botanical.jpg" alt="" /><span>Carefully made. Beautifully yours.</span></div>
  </div>

  if (!user) return <div className="checkout-auth-gate"><Link to="/" className="checkout-brand"><span className="brand-name">RARE <i>&</i> REAL</span></Link><div><LockKeyhole /><p className="eyebrow">Secure checkout</p><h1>Sign in to continue<br /><em>your ritual.</em></h1><p>Purchases are reserved for registered members, helping us keep your orders, delivery and care preferences secure.</p><button className="button button-dark" onClick={() => openAuth('login')}>Sign in securely <ArrowRight size={16} /></button><button className="text-link" onClick={() => navigate(-1)}><ArrowLeft size={14} /> Return to your bag</button></div></div>

  if (!cart.length) return <div className="checkout-auth-gate"><Link to="/" className="checkout-brand"><span className="brand-name">RARE <i>&</i> REAL</span></Link><div><PackageCheck /><p className="eyebrow">Your bag</p><h1>Nothing to<br /><em>check out yet.</em></h1><p>Discover a considered formula and return when your ritual feels complete.</p><button className="button button-dark" onClick={() => navigate('/shop')}>Explore formulas <ArrowRight size={16} /></button></div></div>

  return <div className="checkout-page">
    <header className="checkout-header"><button onClick={() => navigate(-1)}><ArrowLeft /> Back</button><Link to="/" className="checkout-brand"><span className="brand-name">RARE <i>&</i> REAL</span><small>SECURE CHECKOUT</small></Link><span><LockKeyhole size={14} /> Secure & encrypted</span></header>
    <div className="checkout-progress">{['Delivery', 'Payment', 'Review'].map((label, index) => <div key={label} className={step >= index + 1 ? 'active' : ''}><button onClick={() => index + 1 < step && setStep(index + 1)}><span>{step > index + 1 ? <Check /> : index + 1}</span>{label}</button>{index < 2 && <i />}</div>)}</div>
    <main className="checkout-layout">
      <section className="checkout-main">
        <AnimatePresence mode="wait">
          {step === 1 && <motion.div key="delivery" className="checkout-step" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
            <p className="eyebrow">Step 1 of 3</p><h1>Where should we<br /><em>send your ritual?</em></h1>
            <div className="saved-address selected"><span className="radio-dot" /><div><strong>Home <small>Default</small></strong><p>{user.name}<br />14, Pali Hill, Bandra West<br />Mumbai, Maharashtra 400050<br />+91 98765 43210</p></div><button>Edit</button></div>
            <button className="add-new-address"><MapPin /><span><strong>Deliver to a new address</strong><small>Add another home, work or gift address</small></span><ChevronRight /></button>
            <h3 className="checkout-subtitle">Choose delivery</h3>
            <div className="shipping-options"><label className={shipping === 'standard' ? 'selected' : ''}><input type="radio" checked={shipping === 'standard'} onChange={() => setShipping('standard')} /><span className="radio-dot" /><Truck /><div><strong>Considered delivery</strong><small>Arrives Friday, 18 July · 2–4 working days</small></div><b>Complimentary</b></label><label className={shipping === 'express' ? 'selected' : ''}><input type="radio" checked={shipping === 'express'} onChange={() => setShipping('express')} /><span className="radio-dot" /><Sparkles /><div><strong>Express delivery</strong><small>Arrives tomorrow · Order before 4pm</small></div><b>{formatPrice(199)}</b></label></div>
            <label className="delivery-note"><span>Delivery note <small>Optional</small></span><textarea placeholder="Gate code, a safe place, or a note for our delivery partner…" /></label>
            <button className="button button-dark checkout-next" onClick={() => continueStep()}>Continue to payment <ArrowRight /></button>
          </motion.div>}

          {step === 2 && <motion.div key="payment" className="checkout-step" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
            <p className="eyebrow">Step 2 of 3</p><h1>Choose how you’d<br /><em>like to pay.</em></h1>
            <div className="payment-security"><ShieldCheck /><p><strong>Protected payment</strong><span>Your payment information is encrypted end to end and never stored by us.</span></p></div>
            <div className="payment-tabs">{[['upi','UPI',Smartphone],['card','Card',CreditCard],['netbanking','Net banking',Banknote],['wallet','Wallet',Wallet]].map(([id,label,Icon]) => { const I = Icon as typeof Smartphone; return <button key={id as string} className={payment === id ? 'active' : ''} onClick={() => setPayment(id as string)}><I />{label as string}</button> })}</div>
            <div className="payment-form">
              {payment === 'upi' && <><label className="field"><span>UPI ID</span><div className="upi-input"><input placeholder="yourname@bank" /><button>Verify</button></div></label><div className="upi-apps"><span>Or pay with</span><div><button>G Pay</button><button>PhonePe</button><button>Paytm</button></div></div></>}
              {payment === 'card' && <><label className="field"><span>Card number</span><input placeholder="0000  0000  0000  0000" /></label><div className="form-row"><label className="field"><span>Expiry</span><input placeholder="MM / YY" /></label><label className="field"><span>CVV</span><input placeholder="•••" /></label></div><label className="field"><span>Name on card</span><input defaultValue={user.name} /></label><label className="check-field"><input type="checkbox" /><span><Check /></span>Securely save this card for next time</label></>}
              {payment === 'netbanking' && <div className="bank-options">{['HDFC Bank','ICICI Bank','State Bank of India','Axis Bank'].map((bank) => <button key={bank}>{bank}<ChevronRight /></button>)}</div>}
              {payment === 'wallet' && <div className="bank-options">{['Amazon Pay','Mobikwik','Freecharge'].map((bank) => <button key={bank}>{bank}<ChevronRight /></button>)}</div>}
            </div>
            <div className="razorpay-note"><ShieldCheck /> Payments secured by <strong>Razorpay</strong></div>
            <button className="button button-dark checkout-next" onClick={() => continueStep()}>Review order <ArrowRight /></button>
          </motion.div>}

          {step === 3 && <motion.div key="review" className="checkout-step" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
            <p className="eyebrow">Step 3 of 3</p><h1>One last look,<br /><em>then it’s yours.</em></h1>
            <div className="review-block"><div><span><MapPin /></span><p><small>Delivering to</small><strong>Home · {user.name}</strong>14, Pali Hill, Bandra West, Mumbai 400050</p></div><button onClick={() => setStep(1)}>Change</button></div>
            <div className="review-block"><div><span><Truck /></span><p><small>Delivery</small><strong>{shipping === 'standard' ? 'Considered delivery' : 'Express delivery'}</strong>{shipping === 'standard' ? 'Arrives Friday, 18 July' : 'Arrives tomorrow'}</p></div><button onClick={() => setStep(1)}>Change</button></div>
            <div className="review-block"><div><span><CreditCard /></span><p><small>Payment</small><strong>{payment === 'upi' ? 'UPI payment' : payment === 'card' ? 'Credit / debit card' : payment === 'netbanking' ? 'Net banking' : 'Digital wallet'}</strong>Secured by Razorpay</p></div><button onClick={() => setStep(2)}>Change</button></div>
            <label className={`gift-option ${gift ? 'selected' : ''}`}><input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} /><span><Gift /></span><p><strong>Make this a gift</strong><small>Complimentary signature wrapping and a handwritten note</small></p><i>{gift && <Check />}</i></label>
            {gift && <motion.label className="delivery-note" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}><span>Gift note</span><textarea placeholder="Write something thoughtful…" maxLength={180} /></motion.label>}
            <label className="terms-check check-field"><input type="checkbox" defaultChecked /><span><Check /></span>I agree to Rare & Real’s terms of purchase and return policy.</label>
            <button className="button button-dark checkout-next place-order" onClick={placeOrder} disabled={processing}>{processing ? <><i className="button-loader" /> Securing your order…</> : <>Pay {formatPrice(total)} securely <LockKeyhole /></>}</button>
          </motion.div>}
        </AnimatePresence>
      </section>

      <aside className="checkout-summary">
        <div className="summary-heading"><h2>Your ritual</h2><span>{cart.reduce((n, i) => n + i.quantity, 0)} items</span></div>
        <div className="checkout-items">{cart.map(({ product, quantity }) => <div key={product.id}><div className="checkout-item-image"><img src={product.image} alt="" /><span>{quantity}</span></div><p><small>{product.category} · {product.size}</small><strong>{product.name}</strong><span>Qty {quantity}</span></p><b>{formatPrice(product.price * quantity)}</b></div>)}</div>
        <div className="coupon-input"><input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Ritual or gift code" /><button onClick={applyCoupon}>Apply</button></div>
        {discount === 0 && <button className="coupon-hint" onClick={() => setCoupon('RITUAL10')}><Sparkles /> First ritual? Try RITUAL10</button>}
        <div className="checkout-totals"><p><span>Subtotal</span><b>{formatPrice(subtotal)}</b></p>{discount > 0 && <p className="discount"><span>Ritual saving</span><b>−{formatPrice(discount)}</b></p>}<p><span>Delivery</span><b>{shippingCost ? formatPrice(shippingCost) : 'Complimentary'}</b></p><p><span>GST (18%)</span><b>{formatPrice(tax)}</b></p><div><span>Total <small>Including taxes</small></span><strong>{formatPrice(total)}</strong></div></div>
        <div className="checkout-assurance"><ShieldCheck /><p><strong>A considered purchase</strong><span>14-day returns · Authenticity guaranteed · Secure payment</span></p></div>
      </aside>
    </main>
  </div>
}
