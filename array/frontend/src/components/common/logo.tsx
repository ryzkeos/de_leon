import { APP_NAME } from "@/config/app_config";

interface LogoProps { size?: number; name?: boolean; className?: string }

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo_mark" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect className="logo_bg" width="48" height="48" rx="12" />
      <path className="logo_stroke" d="M16 37V11h10a8.5 8.5 0 0 1 0 17H16" />
      <rect className="logo_car" x="21" y="16.5" width="10" height="6" rx="3" />
      <rect className="logo_curb" x="12" y="40" width="24" height="3" rx="1.5" />
    </svg>
  );
}

export function Logo({ size = 32, name = true, className }: LogoProps) {
  return (
    <span className={`logo ${className ?? ""}`}>
      <LogoMark size={size} />
      {name && <span className="logo_name">{APP_NAME.slice(0, 4)}<span className="logo_accent">{APP_NAME.slice(4)}</span></span>}
    </span>
  );
}
