// A running piece of the app in a page of its own, so its widths, its keys and its layouts are the real ones.
import { useEffect, useState, type RefObject } from "react";
import { Fit } from "./Fit";
import { asset } from "./net";

export const useTheme = () => {
  const read = () => (document.documentElement.dataset.libTheme === "dark" ? "dark" : "light");
  const [theme, set] = useState(read);
  useEffect(() => {
    const o = new MutationObserver(() => set(read()));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lib-theme"] });
    set(read());
    return () => o.disconnect();
  }, []);
  return theme;
};
/// `story`: a whole-screen story's id ("settings-web-app-whole-app--open"). `surface`: which of its surfaces.
export function Framed({ story, surface, width = 1180, height = 760, title, inside, onLoad }: { story: string; surface?: string; width?: number; height?: number; title?: string; inside?: RefObject<HTMLIFrameElement | null>; onLoad?: () => void }) {
  const theme = useTheme(), src = asset(`iframe.html?id=${story}&viewMode=story&bare=1&globals=theme:${theme}${surface ? `;surface:${surface}` : ""}`);
  return <Fit width={width}><div className="lib-window" style={{ width }}><iframe key={src} ref={inside} src={src} title={title ?? "The app, running with sample data"} width={width} height={height} loading="lazy" onLoad={onLoad} /></div></Fit>;
}
/// A picture taken from the real app (public/captured/<name>-<light|dark>.webp), for what a browser can't draw. Always labelled as one.
export function Captured({ name, alt, what, both = true, width = 402 }: { name: string; alt: string; what?: string; both?: boolean; width?: number }) {
  const theme = useTheme();
  return (
    <figure className="lib-captured">
      <img src={asset(`captured/${name}${both ? `-${theme}` : ""}.webp`)} alt={alt} width={width} />
      <figcaption><b>Captured from the running app</b>{what ? ` ${what}` : ""}</figcaption>
    </figure>
  );
}
