// React Native for the phone's source, in a browser: React Native for Web, answering as an iPhone where the app
// asks. What iOS itself draws (alerts, action sheets) gets a plain stand-in, so a press still goes somewhere.
import { forwardRef, useEffect, useSyncExternalStore, useState, type ComponentType, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import * as RNW from "react-native-web";
import { local } from "../../lib/net";
import { getScheme, metrics, onScheme, onSize, phoneRoot, setScheme, useMetrics } from "./frame";

export * from "react-native-web";

type Any = Record<string, any>;
/// What the app tells VoiceOver (`accessibilityState`, hint, value), said to a browser's screen reader.
function spoken({ accessibilityState: s, accessibilityHint, accessibilityValue: v, ...p }: Any): Any {
  if (p.pointerEvents === "none") p.dataSet = { ...p.dataSet, untouched: "" };
  if (!s && !v && !accessibilityHint) return p;
  const role = p.accessibilityRole ?? p.role;
  const out: Any = { ...p };
  if (s?.selected != null) out[role === "radio" ? "aria-checked" : /^(tab|option|row|gridcell)$/.test(role) ? "aria-selected" : role === "button" ? "aria-pressed" : "aria-current"] = s.selected;
  if (s?.checked != null) out["aria-checked"] = s.checked;
  if (s?.expanded != null) out["aria-expanded"] = s.expanded;
  if (s?.disabled != null) out["aria-disabled"] = s.disabled;
  if (s?.busy != null) out["aria-busy"] = s.busy;
  if (v) Object.assign(out, { "aria-valuenow": v.now, "aria-valuemin": v.min, "aria-valuemax": v.max, "aria-valuetext": v.text });
  return out;
}
const telling = (Made: unknown, name: string) => { const M = Made as ComponentType<Any>; const Out = forwardRef<unknown, Any>((p, ref) => <M {...spoken(p)} ref={ref} />); Out.displayName = name; return Out; };
export const View = telling(RNW.View, "View");
export const Text = telling(RNW.Text, "Text");
export const Pressable = telling(RNW.Pressable, "Pressable");
/// iOS's switch: the app's own track, with its knob inside.
export const Switch = forwardRef<HTMLButtonElement, Any>(function Switch({ value, onValueChange, disabled, trackColor, thumbColor, accessibilityLabel, accessibilityState, style, testID, ...p }, ref) {
  const V = RNW.View as unknown as ComponentType<Any>;
  const off = disabled ?? accessibilityState?.disabled;
  return (
    <V style={[{ width: 51, height: 31 }, style]}>
      <button ref={ref} type="button" role="switch" aria-checked={!!value} aria-label={accessibilityLabel ?? p["aria-label"]} aria-hidden={p.accessibilityElementsHidden || undefined} disabled={!!off} data-testid={testID}
        onClick={(e) => { e.stopPropagation(); onValueChange?.(!value); }}
        style={{ position: "absolute", inset: 0, padding: 0, border: 0, borderRadius: 16, cursor: "pointer", opacity: off ? 0.45 : 1, transition: "background 160ms", background: String((value ? trackColor?.true : trackColor?.false) ?? (value ? "#34c759" : "#e9e9ea")) }}>
        <span style={{ position: "absolute", top: 2, left: 2, width: 27, height: 27, borderRadius: 14, background: String(thumbColor ?? "#fff"), boxShadow: "0 2px 5px rgba(0,0,0,0.18)", transform: value ? "translateX(20px)" : "none", transition: "transform 160ms cubic-bezier(0.23, 1, 0.32, 1)" }} />
      </button>
    </V>
  );
});
/// A field of several lines starts at one and grows, as on the phone.
export const TextInput = forwardRef<unknown, Any>(function TextInput({ style, ...p }, ref) {
  const T = RNW.TextInput as unknown as ComponentType<Any>;
  return <T {...spoken(p)} ref={ref} {...(p.multiline ? { rows: p.numberOfLines ?? 1 } : {})} style={p.multiline ? [{ fieldSizing: "content" }, style] : style} />;
});

/// React Native's own Image, with a remote sample answered from this folder (lib/net.ts).
const Picture = RNW.Image as unknown as React.ComponentType<Record<string, unknown>> & Record<string, unknown>;
const near = (s: unknown): unknown => (typeof s === "string" ? { uri: local(s) } : s && typeof s === "object" && "uri" in s ? { ...s, uri: local(String((s as { uri: unknown }).uri ?? "")) } : s);
export const Image = Object.assign(({ source, ...p }: Record<string, unknown>) => <Picture {...p} source={near(source)} />, {
  getSize: (_: string, ok: (w: number, h: number) => void) => ok(400, 300), prefetch: async () => true, resolveAssetSource: (s: unknown) => (typeof s === "string" ? { uri: s, width: 100, height: 100 } : s),
});
const pick = (o: Record<string, unknown>) => ("ios" in o ? o.ios : "native" in o ? o.native : o.default);
export const Platform = { OS: "ios", Version: "26.5", isPad: false, isTV: false, isVision: false, isTesting: false, constants: { interfaceIdiom: "phone", reactNativeVersion: { major: 0, minor: 86, patch: 3 } }, select: pick };
export const useWindowDimensions = () => useMetrics();
export const Dimensions = {
  get: () => metrics(),
  set() {},
  addEventListener: (_: string, f: (e: unknown) => void) => ({ remove: onSize(() => f({ window: metrics(), screen: metrics() })) }),
};
export const useColorScheme = () => useSyncExternalStore(onScheme, getScheme);
export const Appearance = {
  getColorScheme: getScheme,
  setColorScheme: (s: string | null) => { if (s === "light" || s === "dark") setScheme(s); },
  addChangeListener: (f: (e: { colorScheme: string }) => void) => ({ remove: onScheme(() => f({ colorScheme: getScheme() })) }),
};
export const TurboModuleRegistry = { get: () => null, getEnforcing: () => ({}) };
export const NativeModules: Record<string, unknown> = {};
export const LogBox = { ignoreLogs() {}, ignoreAllLogs() {} };
export const PixelRatio = { get: () => 3, getFontScale: () => 1, getPixelSizeForLayoutSize: (n: number) => Math.round(n * 3), roundToNearestPixel: (n: number) => Math.round(n * 3) / 3 };
export const BackHandler = { addEventListener: () => ({ remove() {} }), exitApp() {} };
export const LayoutAnimation = { create: () => ({}), configureNext: () => {}, Types: { easeInEaseOut: "easeInEaseOut", easeOut: "easeOut", spring: "spring", linear: "linear", keyboard: "keyboard" }, Properties: { opacity: "opacity", scaleXY: "scaleXY", scaleY: "scaleY" }, Presets: {}, easeInEaseOut() {}, spring() {} };
export const Linking = { openURL: async () => true, openSettings: async () => {}, canOpenURL: async () => true, getInitialURL: async () => null, addEventListener: () => ({ remove() {} }) };
export const AccessibilityInfo = {
  ...(RNW.AccessibilityInfo as object),
  isReduceMotionEnabled: async () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  isScreenReaderEnabled: async () => false,
  isReduceTransparencyEnabled: async () => false,
  isBoldTextEnabled: async () => false,
  addEventListener: () => ({ remove() {} }),
  announceForAccessibility: (words: string) => { const at = document.getElementById("phone-says"); if (at) at.textContent = words; },
  announceForAccessibilityWithOptions() {},
  setAccessibilityFocus() {},
  sendAccessibilityEvent() {},
};
export const DynamicColorIOS = (c: { light: string; dark: string }) => (getScheme() === "dark" ? c.dark : c.light);
export const InputAccessoryView = ({ children }: { children?: ReactNode }) => <>{children}</>;
export const Settings = { get: () => undefined, set() {} };
export const Vibration = { vibrate() {}, cancel() {} };

/// A sheet or page over the app, inside the phone rather than over the whole browser.
export function Modal({ visible = true, transparent, animationType, presentationStyle, onShow, onRequestClose, onDismiss, children }: { visible?: boolean; transparent?: boolean; animationType?: "none" | "slide" | "fade"; presentationStyle?: string; onShow?: () => void; onRequestClose?: () => void; onDismiss?: () => void; children?: ReactNode }) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!visible) return;
    setRoot(phoneRoot());
    const t = setTimeout(() => onShow?.(), 0);
    const key = (e: KeyboardEvent) => e.key === "Escape" && onRequestClose?.();
    addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      removeEventListener("keydown", key);
      onDismiss?.();
    };
  }, [visible]);
  if (!visible || !root) return null;
  const page = presentationStyle === "pageSheet" || presentationStyle === "formSheet";
  return createPortal(
    <div className={page ? "phone-under" : undefined}><div role="dialog" aria-modal="true" className={`phone-modal ${animationType ?? "none"}`} style={{ position: "absolute", inset: page ? "58px 0 0" : 0, ...(page ? { borderRadius: "28px 28px 0 0", overflow: "hidden" } : {}), zIndex: 50, display: "flex", flexDirection: "column", background: transparent ? "transparent" : getScheme() === "dark" ? "#000" : "#fff" }}>
      {children}
    </div></div>,
    root,
  );
}

type Choice = { text?: string; style?: string; onPress?: () => void };
/// iOS's own alert or action sheet: a stand-in drawn by the library, marked as one.
function ask(title: string | undefined, message: string | undefined, choices: Choice[], sheet: boolean) {
  const at = document.createElement("div");
  at.className = `ios-standin ${sheet ? "sheet" : "alert"}`;
  at.dataset.scheme = getScheme();
  phoneRoot().appendChild(at);
  const root = createRoot(at);
  const done = (c?: Choice) => { root.unmount(); at.remove(); c?.onPress?.(); };
  root.render(
    <div className="ios-card" role="alertdialog" aria-label={title || "Choose"}>
      {title ? <b>{title}</b> : null}
      {message ? <p>{message}</p> : null}
      <div className="ios-choices">
        {choices.map((c, i) => <button key={i} type="button" autoFocus={i === 0} className={c.style} onClick={() => done(c)}>{c.text}</button>)}
      </div>
      <small>Stand-in for the iPhone's own {sheet ? "menu" : "alert"}</small>
    </div>,
  );
}
export const Alert = {
  alert: (title?: string, message?: string, buttons?: Choice[]) => ask(title, message, buttons?.length ? buttons : [{ text: "OK" }], false),
  prompt: (title?: string, message?: string) => ask(title, message, [{ text: "OK" }], false),
};
export const ActionSheetIOS = {
  showActionSheetWithOptions: (o: { options: string[]; cancelButtonIndex?: number; destructiveButtonIndex?: number | number[]; title?: string; message?: string }, then: (i: number) => void) =>
    ask(o.title, o.message, o.options.map((text, i) => ({ text, style: i === o.cancelButtonIndex ? "cancel" : [o.destructiveButtonIndex].flat().includes(i) ? "destructive" : undefined, onPress: () => then(i) })), true),
  dismissActionSheet() {},
};
