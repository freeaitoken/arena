import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

const content: Record<string, { eyebrow: string; title: string; copy: string }> = {
  '/faq': { eyebrow: 'Care concierge', title: 'Questions, answered.', copy: 'Everything you may wish to know about our formulas, delivery and considered returns.' },
  '/privacy': { eyebrow: 'Our commitment', title: 'Privacy, clearly.', copy: 'We collect only what helps us care for your experience, protect it carefully and never sell personal information.' },
  '/terms': { eyebrow: 'Legal', title: 'Terms of purchase.', copy: 'Clear terms for a considered relationship between you and Rare & Real Botanics.' },
  '/accessibility': { eyebrow: 'Designed for everyone', title: 'Accessibility.', copy: 'We are committed to making every part of Rare & Real perceivable, operable and understandable.' },
}
export default function ContentPage() {
  const { pathname } = useLocation(); const item = content[pathname] || { eyebrow: 'Rare Journal', title: 'A thoughtful note.', copy: 'Stories about skin, self and the living world.' }
  return <div className="content-page page-top-space"><div className="content-page-hero"><Link to="/"><ArrowLeft /> Home</Link><p className="eyebrow">{item.eyebrow}</p><h1>{item.title}</h1><p>{item.copy}</p></div><div className="content-body"><aside>Last updated · 15 July 2026</aside><article><h2>Considered from the beginning.</h2><p>Rare & Real is built on transparency. That means writing in language that is easy to understand, making choices that respect your time, and keeping the details of our relationship clear.</p><h3>What you can expect</h3><p>We use secure systems, thoughtful processes and a minimum-data approach. Our care team is available to answer any question about your account, an order or the information we hold.</p><div className="content-callout"><strong>Still have a question?</strong><span>Our care concierge replies Monday through Saturday.</span><a href="mailto:care@rareandreal.com">care@rareandreal.com <ArrowRight /></a></div></article></div></div>
}
