import type { ReactNode } from "react";

export function PublicLayout({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return (
    <>
      <a href="#main" className="skip_link">Skip to Content</a>
      <main id="main" className={["public_frame", narrow ? "public_narrow" : ""].join(" ")}>{children}</main>
    </>
  );
}
