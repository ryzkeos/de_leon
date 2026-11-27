import { useEffect, useRef, useState } from "react";

export function Marquee({ text }: { text: string }) {
  const outer = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [distance, set_distance] = useState(0);

  useEffect(() => {
    function measure() {
      if (!outer.current || !inner.current) return;
      const overflow = inner.current.scrollWidth - outer.current.clientWidth;
      set_distance(overflow > 0 ? overflow + 16 : 0);
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [text]);

  return (
    <span ref={outer} className="marquee" title={text}>
      <span
        ref={inner}
        className={["marquee_inner", distance > 0 ? "marquee_active" : ""].join(" ")}
        style={distance > 0 ? ({ "--marquee_distance": `-${distance}px` } as React.CSSProperties) : undefined}
      >
        {text}
      </span>
    </span>
  );
}
