import type { HTMLAttributes, ReactNode } from "react";

export type RowJustify = "start" | "center" | "end" | "between" | "around" | "evenly";

interface RowProps extends HTMLAttributes<HTMLDivElement> {
  justify?: RowJustify;
  wrap?: boolean;
  children: ReactNode;
}

export function Row({ justify = "between", wrap = false, className, children, ...rest }: RowProps) {
  const classes = ["row", `row_${justify}`, wrap ? "row_wrap" : "", className ?? ""].filter(Boolean).join(" ");
  return (
    <div {...rest} className={classes}>
      {children}
    </div>
  );
}
