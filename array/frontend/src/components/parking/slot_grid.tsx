"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

const MIN_CELL_PX = 92;
const GAP_PX = 8;

export function SlotGrid({ count, children }: { count: number; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [columns, set_columns] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node || count === 0) return;
    const measure = () => {
      const fit = Math.max(1, Math.floor((node.clientWidth + GAP_PX) / (MIN_CELL_PX + GAP_PX)));
      const rows = Math.ceil(count / fit);
      set_columns(Math.max(1, Math.ceil(count / rows)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [count]);

  return (
    <ul ref={ref} className="plain_list slot_grid" style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}>
      {children}
    </ul>
  );
}
