// A frame wider than its place is drawn smaller, never cut.
import { useEffect, useRef, useState } from "react";
export function Fit({ width, children }: { width: number; children: React.ReactNode }) {
  const at = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [tall, setTall] = useState<number>();
  useEffect(() => {
    const el = at.current!, inner = el.firstElementChild as HTMLElement;
    const measure = () => {
      const s = Math.min(1, el.clientWidth / width);
      setScale(s);
      setTall(s < 1 ? inner.offsetHeight * s : undefined);
    };
    measure();
    const o = new ResizeObserver(measure);
    o.observe(el);
    o.observe(inner);
    return () => o.disconnect();
  }, [width]);
  return <div ref={at} className="lib-fit" style={{ height: tall }}><div style={{ width, transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: "0 0" }}>{children}</div></div>;
}
