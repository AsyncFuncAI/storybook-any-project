// next/image: a plain picture.
import { forwardRef } from "react";
import { local } from "../../lib/net";
type Any = Record<string, any>;
const Image = forwardRef<HTMLImageElement, Any>(function Image({ src, fill, priority: _p, loader: _l, quality: _q, placeholder: _pl, blurDataURL: _b, unoptimized: _u, overrideSrc: _o, style, ...p }, ref) {
  const url = typeof src === "string" ? src : (src?.src ?? src?.default?.src ?? "");
  return <img {...p} ref={ref} src={local(url)} style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style} />;
});
export default Image;
