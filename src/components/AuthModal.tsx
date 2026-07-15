import { useEffect, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Check, Eye, EyeOff, Leaf, LockKeyhole, X } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { ApiError, authApi } from '../services/api'

const demoMode = import.meta.env.VITE_DEMO_MODE !== 'false'

export default function AuthModal() {
  const { authOpen, authMode, closeAuth, setAuthMode, login, notify } = useStore()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  useEffect(() => {
    if (authOpen) {
      document.body.classList.add('no-scroll')
      setResetSent(false)
    } else document.body.classList.remove('no-scroll')
    return () => document.body.classList.remove('no-scroll')
  }, [authOpen])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!email.includes('@')) return notify('Please enter a valid email address', 'info')
    if (authMode !== 'forgot' && password.length < (demoMode ? 6 : 10)) return notify(`Password must be at least ${demoMode ? 6 : 10} characters`, 'info')
    setLoading(true)
    try {
      if (demoMode) {
        await new Promise((resolve) => setTimeout(resolve, 700))
      } else if (authMode === 'forgot') {
        await authApi.forgotPassword(email)
      } else if (authMode === 'register') {
        await authApi.register(name, email, password)
      } else {
        await authApi.login(email, password, remember)
      }
      if (authMode === 'forgot') setResetSent(true)
      else login(email, authMode === 'register' ? name : undefined)
    } catch (error) {
      notify(error instanceof ApiError ? error.message : 'Unable to sign in securely. Please try again.', 'info')
    } finally { setLoading(false) }
  }

  function social(provider: string) {
    if (!demoMode) return notify(`${provider} sign-in is not enabled for this deployment`, 'info')
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      login(`guest@${provider.toLowerCase()}.com`, 'Aarohi Mehta')
    }, 650)
  }

  const title = authMode === 'login' ? 'Welcome back' : authMode === 'register' ? 'Begin your ritual' : 'Reset your password'
  const copy = authMode === 'login'
    ? 'Sign in to continue your considered skincare journey.'
    : authMode === 'register'
      ? 'Create an account for a ritual made entirely your own.'
      : 'We’ll send a secure reset link to your email.'

  return (
    <AnimatePresence>
      {authOpen && (
        <motion.div className="modal-backdrop auth-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={closeAuth}>
          <motion.section
            className="auth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
            initial={{ opacity: 0, scale: .94, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: .96, y: 20 }}
            transition={{ type: 'spring', damping: 27, stiffness: 220 }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="auth-close icon-button" onClick={closeAuth} aria-label="Close"><X size={19} /></button>
            <div className="auth-visual">
              <img src="/images/ritual-model.jpg" alt="A calm botanical skincare ritual" />
              <div className="auth-visual-overlay" />
              <div className="auth-quote">
                <Leaf size={18} strokeWidth={1.4} />
                <p>“Your skin remembers<br />how you care for it.”</p>
                <span>Rare rituals · Real results</span>
              </div>
            </div>
            <div className="auth-content">
              <AnimatePresence mode="wait">
                <motion.div key={`${authMode}-${resetSent}`} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: .25 }}>
                  {resetSent ? (
                    <div className="reset-success">
                      <div className="success-orb"><Check /></div>
                      <p className="eyebrow">Email on its way</p>
                      <h2>Check your inbox</h2>
                      <p>We sent a secure reset link to <strong>{email}</strong>. It expires in 20 minutes.</p>
                      <button className="button button-dark button-full" onClick={() => setAuthMode('login')}><ArrowLeft size={16} /> Return to sign in</button>
                    </div>
                  ) : (
                    <>
                      <p className="eyebrow">Your private ritual</p>
                      <h2 id="auth-title">{title}</h2>
                      <p className="auth-intro">{copy}</p>

                      {authMode !== 'forgot' && (
                        <div className="social-grid">
                          <button onClick={() => social('Google')} type="button" className="social-button"><span className="google-mark">G</span> Google</button>
                          <button onClick={() => social('Apple')} type="button" className="social-button"><span className="apple-mark">●</span> Apple</button>
                        </div>
                      )}
                      {authMode !== 'forgot' && <div className="auth-divider"><span>or continue with email</span></div>}

                      <form onSubmit={submit} className="auth-form">
                        {authMode === 'register' && (
                          <label className="field"><span>Full name</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Your full name" required /></label>
                        )}
                        <label className="field"><span>Email address</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" required /></label>
                        {authMode !== 'forgot' && (
                          <label className="field"><span>Password</span><div className="password-field"><input type={visible ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} placeholder={demoMode ? 'At least 6 characters' : '10+ characters, uppercase & number'} required /><button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
                        )}
                        {authMode === 'login' && (
                          <div className="form-options"><label className="check-field"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /><span><Check size={11} /></span>Remember me</label><button type="button" className="text-button" onClick={() => setAuthMode('forgot')}>Forgot password?</button></div>
                        )}
                        {authMode === 'register' && <label className="check-field consent"><input type="checkbox" required /><span><Check size={11} /></span>I agree to the Terms and Privacy Policy.</label>}
                        <button type="submit" className="button button-dark button-full auth-submit" disabled={loading}>
                          {loading ? <span className="button-loader" /> : <>{authMode === 'login' ? 'Sign in securely' : authMode === 'register' ? 'Create my account' : 'Send reset link'} <LockKeyhole size={15} /></>}
                        </button>
                      </form>
                      {authMode === 'forgot' ? (
                        <button className="auth-switch" onClick={() => setAuthMode('login')}><ArrowLeft size={14} /> Back to sign in</button>
                      ) : (
                        <p className="auth-switch">{authMode === 'login' ? 'New to Rare & Real?' : 'Already have an account?'} <button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>{authMode === 'login' ? 'Create account' : 'Sign in'}</button></p>
                      )}
                      <p className="secure-note"><LockKeyhole size={12} /> Secure, encrypted authentication</p>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
