import { Children, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

const MIN_CARD_REM = 17;
const GAP_REM = 1;

function balancedColumns(width: number, count: number, rootSize: number, minRem: number, gapRem: number): number {
  if (count <= 1 || width <= 0) return 1;
  const minCard = minRem * rootSize;
  const gap = gapRem * rootSize;
  const fit = Math.max(1, Math.floor((width + gap) / (minCard + gap)));
  const rows = Math.ceil(count / Math.min(fit, count));
  return Math.ceil(count / rows);
}

interface BalancedGridProps {
  children: ReactNode;
  className?: string;
  busy?: boolean;
  minRem?: number;
  gapRem?: number;
  as?: 'div' | 'ul';
}

export function BalancedGrid({ children, className = 'court-grid', busy, minRem = MIN_CARD_REM, gapRem = GAP_REM, as = 'div' }: BalancedGridProps) {
  const ref = useRef<HTMLDivElement & HTMLUListElement>(null);
  const [width, setWidth] = useState(0);
  const count = Children.toArray(children).length;

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    setWidth(node.clientWidth);
    const observer = new ResizeObserver(entries => {
      setWidth(Math.round(entries[0].contentRect.width));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const columns = balancedColumns(width, count, rootSize, minRem, gapRem);
  const style = { '--cols': columns } as CSSProperties;

  const Tag = as;
  return (
    <Tag ref={ref} className={className} style={style} aria-busy={busy}>
      {children}
    </Tag>
  );
}
