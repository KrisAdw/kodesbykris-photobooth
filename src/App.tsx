import { lazy, Suspense, useEffect } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useBooth, type Step } from './store/booth'
import Header from './components/Header'
import FloatingDecor from './components/FloatingDecor'
import Landing from './pages/Landing'
import LayoutPick from './pages/LayoutPick'
import Booth from './pages/Booth'
import Result from './pages/Result'
import Gallery from './pages/Gallery'

// Konva is big; only load it when someone reaches the decorate step.
const Decorate = lazy(() => import('./pages/Decorate'))

const PAGES: Record<Step, React.ComponentType> = {
  landing: Landing,
  layout: LayoutPick,
  booth: Booth,
  decorate: Decorate,
  result: Result,
  gallery: Gallery,
}

export default function App() {
  const step = useBooth((s) => s.step)

  // Keep the phone/browser back button working with our step-based navigation.
  useEffect(() => {
    history.replaceState({ step: 'landing' }, '')
    const onPop = (e: PopStateEvent) => useBooth.setState({ step: (e.state?.step as Step) ?? 'landing' })
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    if (history.state?.step !== step) history.pushState({ step }, '')
  }, [step])

  const Page = PAGES[step]
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-dvh flex-col">
        <FloatingDecor />
        <Header />
        <AnimatePresence mode="wait">
          <motion.main
            key={step}
            className="relative z-10 flex flex-1 flex-col"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25 }}
          >
            <Suspense fallback={<p className="m-auto font-display text-ink-soft">loading…</p>}>
              <Page />
            </Suspense>
          </motion.main>
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
