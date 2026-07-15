import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { StoreProvider } from './context/StoreContext'
import Layout from './components/Layout'

const HomePage = lazy(() => import('./pages/HomePage'))
const ShopPage = lazy(() => import('./pages/ShopPage'))
const ProductPage = lazy(() => import('./pages/ProductPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'))
const QuizPage = lazy(() => import('./pages/QuizPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const ContentPage = lazy(() => import('./pages/ContentPage'))

function PageLoader() {
  return <div className="page-loader"><span className="brand-name">RARE <i>&</i> REAL</span><div><i /></div></div>
}

export default function App() {
  return <BrowserRouter><StoreProvider><Suspense fallback={<PageLoader />}><Routes>
    <Route path="/admin/*" element={<AdminPage />} />
    <Route element={<Layout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/shop" element={<ShopPage />} />
      <Route path="/product/:id" element={<ProductPage />} />
      <Route path="/account/*" element={<AccountPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/quiz" element={<QuizPage />} />
      <Route path="/faq" element={<ContentPage />} />
      <Route path="/privacy" element={<ContentPage />} />
      <Route path="/terms" element={<ContentPage />} />
      <Route path="/accessibility" element={<ContentPage />} />
      <Route path="/journal/*" element={<ContentPage />} />
      <Route path="*" element={<ContentPage />} />
    </Route>
  </Routes></Suspense></StoreProvider></BrowserRouter>
}
