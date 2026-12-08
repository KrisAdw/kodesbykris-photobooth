import { motion } from 'motion/react'
import { Trash2 } from 'lucide-react'
import Modal from './Modal'

type Props = {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Cute replacement for window.confirm() for destructive actions. */
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', busy, onConfirm, onCancel }: Props) {
  return (
    <Modal open={open} onClose={onCancel} label={title}>
      <motion.div
        initial={{ scale: 0.85, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 10 }}
        transition={{ type: 'spring', bounce: 0.4, duration: 0.4 }}
        className="flex w-full max-w-sm flex-col items-center gap-4 rounded-[2rem] bg-cream p-7 text-center shadow-[var(--shadow-soft)]"
        data-modal-content
      >
        <span className="grid size-16 place-items-center rounded-full bg-pink text-ink">
          <Trash2 size={28} />
        </span>
        <h3 className="text-2xl font-bold">{title}</h3>
        <p className="text-ink-soft">{message}</p>
        <div className="mt-2 flex w-full gap-3">
          <button className="btn btn-secondary flex-1 text-base" onClick={onCancel} autoFocus>
            Keep it
          </button>
          <button className="btn btn-danger flex-1 text-base" onClick={onConfirm} disabled={busy}>
            {busy ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </motion.div>
    </Modal>
  )
}
