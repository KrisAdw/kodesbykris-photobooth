import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'

/** Clicks on these stay inside the modal; a click anywhere else closes it. */
const KEEP_OPEN = '[data-modal-content], button, a, input, textarea, img, video'

/** Open modals, newest last, so Escape only closes the one on top. */
const stack: string[] = []

type Props = {
  open: boolean
  onClose: () => void
  children: ReactNode
  /** Extra classes for the dimmed backdrop. */
  backdropClassName?: string
  /** Extra classes for the centred content area. */
  className?: string
  label?: string
}

/**
 * Renders into <body> so it always sits above the header and page transitions
 * (a modal inside the animated <main> would be trapped under them).
 */
export default function Modal({ open, onClose, children, backdropClassName = 'bg-ink/50', className = '', label }: Props) {
  const id = useId()
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    stack.push(id)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === id) {
        e.stopPropagation()
        closeRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      stack.splice(stack.indexOf(id), 1)
      if (!stack.length) document.body.style.overflow = prevOverflow
    }
  }, [open, id])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal"
          className="fixed inset-0 z-[100]"
          role="dialog"
          aria-modal="true"
          aria-label={label}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className={`absolute inset-0 backdrop-blur-md ${backdropClassName}`} onClick={onClose} />
          <div
            className={`relative flex size-full flex-col items-center justify-center p-4 ${className}`}
            onClick={(e) => {
              // Anything that isn't real content (photo, button, a dialog card) counts as "outside".
              if (!(e.target as Element).closest(KEEP_OPEN)) onClose()
            }}
          >
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
