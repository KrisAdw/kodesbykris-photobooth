export default function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="18" fill="#FFAFCC" />
      <rect x="12" y="20" width="40" height="30" rx="9" fill="#FFF8F0" />
      <rect x="22" y="14" width="20" height="8" rx="3" fill="#FFF8F0" />
      <circle cx="32" cy="35" r="10" fill="#CDB4DB" />
      <circle cx="32" cy="35" r="5" fill="#5A4A6B" />
      <circle cx="29.5" cy="32.5" r="1.6" fill="#fff" />
      <circle cx="45" cy="26" r="2" fill="#FFAFCC" />
    </svg>
  )
}
