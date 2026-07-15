import { ArrowUpRight, Instagram, Leaf, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'

export default function Footer() {
  const { notify } = useStore()
  return <footer className="site-footer">
    <div className="footer-top">
      <div className="footer-manifesto"><Leaf /><p>Purity you can trace.<br />Results you can feel.</p></div>
      <div className="footer-newsletter">
        <p className="eyebrow">Letters from the greenhouse</p>
        <h2>Ritual notes, considered slowly.</h2>
        <form onSubmit={(e) => { e.preventDefault(); notify('Welcome to our private journal'); (e.currentTarget.elements[0] as HTMLInputElement).value = '' }}><Mail size={17} /><input type="email" placeholder="Your email address" aria-label="Email address" required /><button>Join <ArrowUpRight size={16} /></button></form>
        <small>Thoughtful notes only. Unsubscribe with ease.</small>
      </div>
    </div>
    <div className="footer-links">
      <div><p className="footer-label">Discover</p><Link to="/shop">Shop all</Link><Link to="/shop?sort=new">New arrivals</Link><Link to="/#ritual">Build a ritual</Link><Link to="/shop">Sets & edits</Link></div>
      <div><p className="footer-label">Our world</p><Link to="/#story">Our philosophy</Link><Link to="/#science">Ingredient library</Link><Link to="/#story">Traceability</Link><Link to="/#journal">Journal</Link></div>
      <div><p className="footer-label">Care</p><Link to="/account">My account</Link><Link to="/account/orders">Track an order</Link><a href="mailto:care@rareandreal.com">Contact us</a><Link to="/faq">Shipping & returns</Link></div>
      <div className="footer-social"><p className="footer-label">Follow the ritual</p><a href="https://instagram.com" target="_blank" rel="noreferrer"><Instagram size={17} /> Instagram</a><a href="mailto:care@rareandreal.com"><Mail size={17} /> care@rareandreal.com</a><p>Care concierge<br /><strong>Mon–Sat · 10am–7pm IST</strong></p></div>
    </div>
    <div className="footer-bottom"><span>© 2026 Rare & Real Botanics</span><div><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/accessibility">Accessibility</Link></div><span>Made consciously in India</span></div>
  </footer>
}
