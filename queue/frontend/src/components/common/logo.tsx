import { useId } from "react";

export function Logo({ size = 36 }: { size?: number }) {
  const id = useId();
  return (
    <svg className="logo_mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7db4ff" />
          <stop offset="1" stopColor="#3a6fe0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id})`} />
      <circle cx="31" cy="28" r="13" fill="none" stroke="#fff" strokeWidth="6" />
      <path d="M40 37l8 8" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <circle cx="19" cy="54" r="3" fill="#fff" />
      <circle cx="31" cy="54" r="3" fill="#fff" fillOpacity="0.7" />
      <circle cx="43" cy="54" r="3" fill="#fff" fillOpacity="0.4" />
    </svg>
  );
}
