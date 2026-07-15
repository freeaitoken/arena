import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Header from './Header'
import Footer from './Footer'
import AuthModal from './AuthModal'
import { CartDrawer, SearchOverlay, Toasts } from './Overlays'

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    const section = pathname.startsWith('/product/') ? 'Formula' : pathname.startsWith('/shop') ? 'The Collection' : pathname.startsWith('/account') ? 'My Account' : pathname.startsWith('/quiz') ? 'Skin Consultation' : ''
    document.title = section ? `${section} — Rare & Real` : 'Rare & Real — Botanical Intelligence'
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute('href', `https://rareandreal.com${pathname === '/' ? '/' : pathname}`)
  }, [pathname])
  const isCheckout = pathname.startsWith('/checkout')
  return <>
    {!isCheckout && <Header />}
    <main id="main"><Outlet /></main>
    {!isCheckout && <Footer />}
    <AuthModal />
    <CartDrawer />
    <SearchOverlay />
    <Toasts />
  </>
}
