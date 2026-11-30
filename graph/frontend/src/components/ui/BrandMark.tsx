export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect className="brand-mark-bg" width="32" height="32" rx="6" />
      <rect className="brand-mark-frame" x="6" y="6" width="20" height="20" rx="3" />
      <path className="brand-mark-line" d="M10 16 L14 12 L18 16 L22 12" />
      <circle className="brand-mark-dot" cx="16" cy="22" r="3" />
      <path className="brand-mark-line" d="M16 25 L16 27" />
    </svg>
  );
}
