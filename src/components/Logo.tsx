export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="var(--accent)" />
      <path d="M12 46 C 22 46, 26 18, 36 18 S 50 30, 54 22" fill="none" stroke="var(--accent-ink)" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M22 14 L50 28" stroke="var(--accent-ink)" strokeWidth="3" strokeLinecap="round" opacity=".55" />
      <circle cx="36" cy="18" r="4" fill="var(--accent-ink)" />
    </svg>
  )
}
