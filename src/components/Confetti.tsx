import { motion } from 'motion/react'
import { useMemo } from 'react'

/** Small deterministic hash so render stays pure. */
const rand = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

const COLORS = ['#FFAFCC', '#CDB4DB', '#BDE0FE', '#FFF1B8', '#C8F0DC', '#FFC8DD']

export default function Confetti({ count = 40 }: { count?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        i,
        x: rand(i, 1) * 100,
        delay: rand(i, 2) * 0.4,
        dur: 1.8 + rand(i, 3) * 1.4,
        rot: rand(i, 4) * 720 - 360,
        size: 8 + rand(i, 5) * 8,
        color: COLORS[i % COLORS.length],
        round: rand(i, 6) > 0.5,
      })),
    [count],
  )
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {bits.map((b) => (
        <motion.span
          key={b.i}
          className="absolute top-0 block"
          style={{
            left: `${b.x}%`,
            width: b.size,
            height: b.size * (b.round ? 1 : 0.5),
            background: b.color,
            borderRadius: b.round ? '50%' : 2,
          }}
          initial={{ y: -20, rotate: 0, opacity: 1 }}
          animate={{ y: '105vh', rotate: b.rot, opacity: [1, 1, 0] }}
          transition={{ duration: b.dur, delay: b.delay, ease: 'easeIn' }}
        />
      ))}
    </div>
  )
}
