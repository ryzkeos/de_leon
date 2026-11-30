export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="6" fill="currentColor" />
      <rect x="6" y="6" width="20" height="20" rx="3" stroke="var(--color-primary-text)" strokeWidth="2" />
      <path d="M10 16 L14 12 L18 16 L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="16" cy="22" r="3" fill="currentColor" />
      <path d="M16 25 L16 27" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
