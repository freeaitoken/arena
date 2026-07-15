import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { products } from '../data/products'

const questions = [
  { title: 'How does your skin feel by midday?', options: ['Comfortable and balanced', 'Tight or a little dry', 'Shiny through the T-zone', 'Reactive or easily flushed'] },
  { title: 'What would you most like to support?', options: ['Deep, lasting hydration', 'Smoother texture and fine lines', 'Clarity and balanced pores', 'Calm and barrier resilience'] },
  { title: 'How would you describe your climate?', options: ['Warm and humid', 'Warm and dry', 'Cool and dry', 'It changes often'] },
  { title: 'How much time feels right for your ritual?', options: ['One quiet minute', 'A simple three steps', 'I love a layered ritual', 'It depends on the day'] },
  { title: 'How does your skin respond to new actives?', options: ['Usually very well', 'I introduce them slowly', 'It can be sensitive', 'I’m not quite sure'] },
  { title: 'What texture do you instinctively reach for?', options: ['Weightless and watery', 'Silky serum', 'Cushioning cream', 'Nourishing oil'] },
]

export default function QuizPage() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<string[]>([])
  const completed = step >= questions.length
  function choose(answer: string) { const next = [...answers.slice(0, step), answer]; setAnswers(next); setTimeout(() => setStep(step + 1), 230) }
  return <div className="quiz-page page-top-space">
    <Link to="/" className="quiz-exit"><ArrowLeft /> Exit consultation</Link>
    {!completed ? <>
      <div className="quiz-progress"><span style={{ width: `${((step + 1) / questions.length) * 100}%` }} /></div>
      <div className="quiz-step-count">0{step + 1} <i /> 0{questions.length}</div>
      <AnimatePresence mode="wait"><motion.section className="quiz-question" key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
        <p className="eyebrow">Your skin, considered</p><h1>{questions[step].title}</h1><p>Choose the answer that feels closest. There is no wrong response.</p><div>{questions[step].options.map((option, index) => <button onClick={() => choose(option)} key={option} className={answers[step] === option ? 'selected' : ''}><span>0{index + 1}</span>{option}<i>{answers[step] === option ? <Check /> : <ArrowRight />}</i></button>)}</div>{step > 0 && <button className="quiz-back" onClick={() => setStep(step - 1)}><ArrowLeft /> Previous question</button>}
      </motion.section></AnimatePresence>
    </> : <motion.section className="quiz-results" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}><div className="quiz-result-title"><Sparkles /><p className="eyebrow">Your personal edit</p><h1>A ritual for<br /><em>calm resilience.</em></h1><p>Your skin is asking for consistent hydration, gentle renewal and formulas that strengthen before they stimulate.</p></div><div className="quiz-result-summary"><div><span>Skin rhythm</span><strong>Dehydrated · Sensitive</strong></div><div><span>Primary focus</span><strong>Barrier resilience</strong></div><div><span>Ideal ritual</span><strong>Three simple steps</strong></div></div><div className="quiz-product-results">{products.slice(0,3).map((p,i) => <ProductCard key={p.id} product={p} index={i} />)}</div><Link className="button button-dark" to="/shop">Explore your complete ritual <ArrowRight /></Link></motion.section>}
  </div>
}
