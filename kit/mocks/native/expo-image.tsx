// expo-image as an <img>: the same source, fit, position and tint.
import { forwardRef, useImperativeHandle } from "react";
import { View, StyleSheet } from "react-native-web";
import { local } from "../../lib/net";

type Source = string | number | { uri?: string } | null | undefined;
export type ImageProps = Record<string, unknown> & { source?: Source | Source[]; contentFit?: string; contentPosition?: unknown; tintColor?: string; accessibilityLabel?: string; alt?: string; onLoad?: (e: unknown) => void; onError?: (e: unknown) => void; onDisplay?: () => void };
const uri = (s: Source | Source[]): string => (Array.isArray(s) ? uri(s.at(-1)) : typeof s === "string" ? s : s && typeof s === "object" ? (s.uri ?? "") : "");
const at = (p: unknown): string => {
  if (typeof p === "string") return p;
  if (!p || typeof p !== "object") return "50% 50%";
  const { top, left, right, bottom } = p as Record<string, string | number>;
  const len = (v: string | number) => (typeof v === "number" ? `${v}px` : v);
  return `${left != null ? len(left) : right != null ? `right ${len(right)}` : "50%"} ${top != null ? len(top) : bottom != null ? `bottom ${len(bottom)}` : "50%"}`;
};
const Shown = forwardRef<unknown, ImageProps>(function Image({ source, contentFit = "cover", contentPosition, tintColor, accessibilityLabel, alt, onLoad, onError, onDisplay, style, children, transition: _t, placeholder: _p, cachePolicy: _c, recyclingKey: _r, priority: _pr, autoplay: _a, allowDownscaling: _d, placeholderContentFit: _pf, accessible: _ac, blurRadius, ...rest }: ImageProps, ref) {
  useImperativeHandle(ref, () => ({ startAnimating() {}, stopAnimating() {} }));
  const src = uri(source as Source);
  const flat = (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;
  const tint = tintColor ?? (flat.tintColor as string | undefined);
  const { tintColor: _tc, ...box } = flat;
  const V = View as unknown as React.ComponentType<Record<string, unknown>>;
  return (
    <V {...rest} style={[{ overflow: "hidden" }, box]}>
      {src ? (
        tint ? (
          <span role={accessibilityLabel ? "img" : undefined} aria-label={accessibilityLabel} style={{ position: "absolute", inset: 0, background: tint, maskImage: `url(${local(src)})`, maskSize: contentFit, maskPosition: "center", maskRepeat: "no-repeat" }} />
        ) : (
          <img
            src={src}
            alt={accessibilityLabel ?? alt ?? ""}
            draggable={false}
            onLoad={(e) => { onLoad?.({ source: { url: src, width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight }, cacheType: "none" }); onDisplay?.(); }}
            onError={() => onError?.({ error: "not found" })}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: contentFit === "contain" ? "contain" : contentFit === "fill" ? "fill" : contentFit === "none" ? "none" : contentFit === "scale-down" ? "scale-down" : "cover", objectPosition: at(contentPosition), filter: blurRadius ? `blur(${blurRadius}px)` : undefined }}
          />
        )
      ) : null}
      {children as React.ReactNode}
    </V>
  );
});
export const Image = Object.assign(Shown, {
  prefetch: async () => true,
  clearMemoryCache: async () => true,
  clearDiskCache: async () => true,
  getCachePathAsync: async () => null,
  loadAsync: async (s: Source) => ({ uri: uri(s), width: 100, height: 100 }),
  configureCache() {},
});
export const ImageBackground = Image;
export const useImage = (s: Source) => ({ uri: uri(s), width: 100, height: 100 });
