import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, ChevronRight, Clock3, CreditCard, Gift, Heart, Home, LogOut, MapPin, Package, Plus, Settings, ShieldCheck, Sparkles, Truck, UserRound } from 'lucide-react'
import { formatPrice, orders, products } from '../data/products'
import ProductCard from '../components/ProductCard'
import { useStore } from '../context/StoreContext'

const navItems = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'payments', label: 'Payment methods', icon: CreditCard },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Account settings', icon: Settings },
]

export default function AccountPage() {
  const { user, openAuth, logout, wishlist, notify } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const active = location.pathname.split('/')[2] || 'overview'
  const [tracking, setTracking] = useState<string | null>(null)

  if (!user) return <section className="account-gate page-top-space"><div className="gate-image"><img src="/images/ritual-model.jpg" alt="" /></div><div><p className="eyebrow">Your private space</p><h1>Welcome to your<br /><em>considered ritual.</em></h1><p>Sign in to view orders, saved formulas and recommendations made for your skin.</p><button className="button button-dark" onClick={() => openAuth('login')}>Sign in to continue <ChevronRight size={16} /></button><button className="text-link" onClick={() => openAuth('register')}>New here? Create an account</button></div></section>

  const firstName = user.name.split(' ')[0]
  return <div className="account-page page-top-space">
    <header className="account-welcome"><div><p className="eyebrow">My Rare & Real</p><h1>Good morning, <em>{firstName}.</em></h1><p>Your ritual is looking beautifully consistent.</p></div><div className="member-pill"><span>R&R</span><div><small>Ritual Member</small><strong>Since July 2026</strong></div></div></header>
    <div className="account-layout">
      <aside className="account-sidebar"><div className="account-user"><span>{user.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><div><strong>{user.name}</strong><small>{user.email}</small></div></div><nav>{navItems.map(({ id, label, icon: Icon }) => <Link key={id} to={id === 'overview' ? '/account' : `/account/${id}`} className={active === id ? 'active' : ''}><Icon size={17} />{label}<ChevronRight size={14} /></Link>)}</nav><button className="logout-button" onClick={() => { logout(); navigate('/') }}><LogOut size={16} /> Sign out</button></aside>
      <main className="account-content">
        <AnimatePresence mode="wait"><motion.div key={active} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          {active === 'overview' && <Overview firstName={firstName} onTrack={setTracking} />}
          {active === 'orders' && <Orders onTrack={setTracking} />}
          {active === 'wishlist' && <Wishlist wishlist={wishlist} />}
          {active === 'addresses' && <Addresses notify={notify} />}
          {active === 'payments' && <Payments />}
          {active === 'notifications' && <Notifications />}
          {active === 'settings' && <SettingsPanel user={user} notify={notify} />}
        </motion.div></AnimatePresence>
      </main>
    </div>
    <AnimatePresence>{tracking && <TrackingModal id={tracking} onClose={() => setTracking(null)} />}</AnimatePresence>
  </div>
}

function Overview({ firstName, onTrack }: { firstName: string; onTrack: (id: string) => void }) {
  return <>
    <div className="dashboard-title"><div><p className="eyebrow">At a glance</p><h2>Your ritual, {firstName}</h2></div><button className="button button-outline">Take skin check-in <Sparkles size={15} /></button></div>
    <div className="dashboard-cards">
      <div className="status-card delivery-card"><div className="status-icon"><Truck /></div><p className="eyebrow">Arriving soon</p><h3>Your ritual is on its way.</h3><div className="mini-progress"><span /><span /><span className="muted" /><span className="muted" /></div><div className="delivery-meta"><div><small>Order</small><strong>#RR-240718</strong></div><div><small>Expected</small><strong>18 July</strong></div></div><button onClick={() => onTrack('RR-240718')}>Track your order <ChevronRight size={14} /></button></div>
      <div className="status-card points-card"><Gift /><p className="eyebrow">Ritual rewards</p><strong>340</strong><span>points to bloom</span><div><i style={{ width: '68%' }} /></div><small>160 points until your next reward</small><button>Explore rewards <ChevronRight size={14} /></button></div>
      <div className="status-card skin-card"><Sparkles /><p className="eyebrow">Skin profile</p><h3>Make your ritual truly yours.</h3><p>Tell us about your skin and receive thoughtful recommendations.</p><button>Complete profile · 2 min <ChevronRight size={14} /></button></div>
    </div>
    <div className="recent-order-section"><div className="dashboard-title small"><h2>Recent order</h2><Link to="/account/orders">View all orders <ChevronRight size={14} /></Link></div><OrderRow order={orders[0]} onTrack={onTrack} /></div>
    <div className="recently-viewed"><div className="dashboard-title small"><h2>Continue where you left off</h2><Link to="/shop">View collection <ChevronRight size={14} /></Link></div><div className="mini-products">{products.slice(0, 3).map((product) => <Link key={product.id} to={`/product/${product.id}`}><img src={product.image} alt="" /><div><small>{product.category}</small><strong>{product.name}</strong><span>{formatPrice(product.price)}</span></div></Link>)}</div></div>
  </>
}

function Orders({ onTrack }: { onTrack: (id: string) => void }) {
  return <><div className="dashboard-title"><div><p className="eyebrow">Order history</p><h2>Your orders</h2></div><label className="account-select">Show <select><option>All orders</option><option>In progress</option><option>Delivered</option></select></label></div><div className="orders-list">{orders.map((order) => <OrderRow key={order.id} order={order} onTrack={onTrack} />)}</div></>
}
function OrderRow({ order, onTrack }: { order: typeof orders[0]; onTrack: (id: string) => void }) {
  return <article className="order-row"><div className="order-images"><img src={products[0].image} alt="" />{order.items > 1 && <img src={products[1].image} alt="" />}</div><div className="order-main"><span className={`order-status ${order.status.toLowerCase()}`}>{order.status === 'Shipped' && <Truck size={12} />}{order.status === 'Delivered' && <CheckIcon />} {order.status}</span><h3>Order #{order.id}</h3><p>{order.date} · {order.items} {order.items === 1 ? 'item' : 'items'} · {formatPrice(order.total)}</p></div><div className="order-actions">{order.status === 'Shipped' && <button className="button button-dark" onClick={() => onTrack(order.id)}>Track order</button>}<button>View details <ChevronRight size={14} /></button>{order.status === 'Delivered' && <button>Download invoice</button>}</div></article>
}
function CheckIcon() { return <ShieldCheck size={12} /> }
function Wishlist({ wishlist }: { wishlist: string[] }) {
  const saved = useMemo(() => products.filter((p) => wishlist.includes(p.id)), [wishlist])
  return <><div className="dashboard-title"><div><p className="eyebrow">Saved for later</p><h2>Your wishlist</h2></div><span>{saved.length} formulas</span></div>{saved.length ? <div className="product-grid account-product-grid">{saved.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div> : <div className="empty-account"><Heart /><h3>Nothing saved yet</h3><p>Keep your favourite formulas close while you consider your ritual.</p><Link to="/shop" className="button button-dark">Explore formulas</Link></div>}</>
}
function Addresses({ notify }: { notify: (message: string) => void }) {
  return <><div className="dashboard-title"><div><p className="eyebrow">Delivery details</p><h2>Saved addresses</h2></div><button className="button button-dark" onClick={() => notify('Address editor opened')}><Plus size={15} /> Add address</button></div><div className="address-grid"><div className="address-card"><span>Default</span><MapPin /><h3>Home</h3><p>Aarohi Mehta<br />14, Pali Hill, Bandra West<br />Mumbai, Maharashtra 400050<br />+91 98765 43210</p><div><button>Edit</button><button>Remove</button></div></div><button className="add-address-card" onClick={() => notify('Address editor opened')}><Plus /><span>Add another address</span></button></div></>
}
function Payments() { return <><div className="dashboard-title"><div><p className="eyebrow">Secure payments</p><h2>Payment methods</h2></div><button className="button button-dark"><Plus size={15} /> Add card</button></div><div className="payment-card"><div className="card-chip" /><strong>VISA</strong><p>•••• &nbsp;•••• &nbsp;•••• &nbsp;4821</p><div><span>Aarohi Mehta</span><span>08 / 29</span></div></div><p className="payment-secure"><ShieldCheck /> Your payment details are tokenised and never stored on Rare & Real servers.</p></> }
function Notifications() { return <><div className="dashboard-title"><div><p className="eyebrow">Stay in the know</p><h2>Notifications</h2></div></div><div className="settings-list">{['Order and delivery updates', 'Restock notifications', 'Ritual reminders', 'Private offers and early access', 'Rare Journal letters'].map((label, i) => <label key={label}><span><strong>{label}</strong><small>{i === 0 ? 'Email, SMS and in-app' : 'Email and in-app'}</small></span><input type="checkbox" defaultChecked={i < 3} /><i /></label>)}</div></> }
function SettingsPanel({ user, notify }: { user: { name: string; email: string }; notify: (message: string) => void }) { return <><div className="dashboard-title"><div><p className="eyebrow">Profile & security</p><h2>Account settings</h2></div></div><form className="profile-form" onSubmit={(e) => { e.preventDefault(); notify('Profile changes saved') }}><div className="form-row"><label className="field"><span>Full name</span><input defaultValue={user.name} /></label><label className="field"><span>Email address</span><input defaultValue={user.email} /></label></div><div className="form-row"><label className="field"><span>Phone number</span><input defaultValue="+91 98765 43210" /></label><label className="field"><span>Date of birth</span><input type="date" /></label></div><button className="button button-dark">Save changes</button></form><div className="security-panel"><ShieldCheck /><div><h3>Password & security</h3><p>Your password was last changed 3 months ago. Two-factor authentication is recommended.</p></div><button>Manage security <ChevronRight /></button></div></> }

function TrackingModal({ id, onClose }: { id: string; onClose: () => void }) {
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}><motion.div className="tracking-modal" initial={{ scale: .95, y: 15 }} animate={{ scale: 1, y: 0 }} onClick={(e) => e.stopPropagation()}><button className="modal-x" onClick={onClose}>×</button><p className="eyebrow">Order #{id}</p><h2>Your ritual is<br /><em>on its way.</em></h2><div className="tracking-estimate"><Truck /><div><small>Estimated arrival</small><strong>Friday, 18 July</strong></div></div><div className="tracking-timeline">{[['Order confirmed','12 Jul · 10:42 AM'],['Carefully packed','13 Jul · 04:18 PM'],['Shipped with Blue Dart','14 Jul · 09:06 AM'],['Out for delivery','Expected 18 Jul']].map(([label,time], i) => <div className={i < 3 ? 'done' : ''} key={label}><span>{i < 3 ? <CheckIcon /> : <Clock3 />}</span><p><strong>{label}</strong><small>{time}</small></p></div>)}</div><div className="tracking-number"><span>Tracking number</span><strong>BDR7192034881</strong><button>Copy</button></div><button className="button button-dark button-full" onClick={onClose}>Done</button></motion.div></motion.div>
}
