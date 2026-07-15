import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '../context/StoreContext'

const navItems = [
  { label: 'Shop', to: '/shop' },
  { label: 'The Ritual', to: '/#ritual' },
  { label: 'Ingredients', to: '/#science' },
  { label: 'Our World', to: '/#story' },
]

export default function Header() {
  const location = useLocation()
  const { user, openAuth, setCartOpen, setSearchOpen, cartCount } = useStore()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const isHome = location.pathname === '/'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 42)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setMenuOpen(false), [location.pathname, location.hash])

  const light = isHome && !scrolled
  return (
    <>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${light ? 'is-light' : ''}`}>
        <button className="icon-button mobile-menu-button" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
        <nav className="header-nav header-nav-left" aria-label="Main navigation">
          {navItems.slice(0, 2).map((item) => <NavLink key={item.label} to={item.to}>{item.label}</NavLink>)}
        </nav>
        <Link to="/" className="brand-lockup" aria-label="Rare and Real home">
          <span className="brand-name">RARE <i>&</i> REAL</span>
          <span className="brand-subtitle">Botanical Intelligence</span>
        </Link>
        <nav className="header-nav header-nav-right" aria-label="Secondary navigation">
          {navItems.slice(2).map((item) => <NavLink key={item.label} to={item.to}>{item.label}</NavLink>)}
        </nav>
        <div className="header-actions">
          <button className="icon-button" onClick={() => setSearchOpen(true)} aria-label="Search"><Search size={19} strokeWidth={1.5} /></button>
          {user ? (
            <Link className="icon-button" to="/account" aria-label="My account"><UserRound size={19} strokeWidth={1.5} /></Link>
          ) : (
            <button className="icon-button" onClick={() => openAuth('login')} aria-label="Sign in"><UserRound size={19} strokeWidth={1.5} /></button>
          )}
          <button className="icon-button bag-button" onClick={() => user ? setCartOpen(true) : openAuth('login')} aria-label={`Shopping bag with ${cartCount} items`}>
            <ShoppingBag size={19} strokeWidth={1.5} />
            {cartCount > 0 && <span className="bag-count">{cartCount}</span>}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div className="mobile-menu" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 30, stiffness: 260 }}>
            <div className="mobile-menu-top">
              <span className="brand-name">RARE <i>&</i> REAL</span>
              <button className="icon-button" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X /></button>
            </div>
            <div className="mobile-menu-links">
              {navItems.map((item, index) => (
                <motion.div key={item.label} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .1 + index * .06 }}>
                  <Link to={item.to}><small>0{index + 1}</small>{item.label}</Link>
                </motion.div>
              ))}
              <Link to={user ? '/account' : '#'} onClick={() => !user && openAuth('login')}><small>05</small>{user ? 'My Account' : 'Sign In'}</Link>
            </div>
            <p className="mobile-menu-note">Skincare made with uncommon honesty.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
