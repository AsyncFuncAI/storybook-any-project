// The phone the library draws: its size, its safe area, and where its sheets and alerts go. A story's phone is a
// box on the page (points, not the window); the whole-app page (pages/phone.html) is a window of its own.
import { useSyncExternalStore } from "react";

export type PhoneSize = { width: number; height: number };
export const IPHONE = { width: 402, height: 874 };
export const INSETS = { top: 62, bottom: 34, left: 0, right: 0 };

let boxed: PhoneSize | null = null;
const heard = new Set<() => void>();
export const phoneSize = (): PhoneSize => boxed ?? { width: innerWidth, height: innerHeight };
export function setPhoneSize(size: PhoneSize | null) {
  if (boxed?.width === size?.width && boxed?.height === size?.height) return;
  boxed = size;
  heard.forEach((f) => f());
}
let last: { width: number; height: number; scale: number; fontScale: number } = { width: 0, height: 0, scale: 3, fontScale: 1 };
export const metrics = () => {
  const { width, height } = phoneSize();
  if (last.width !== width || last.height !== height) last = { width, height, scale: 3, fontScale: 1 };
  return last;
};
export function onSize(f: () => void) {
  heard.add(f);
  addEventListener("resize", f);
  return () => {
    heard.delete(f);
    removeEventListener("resize", f);
  };
}
export const useMetrics = () => useSyncExternalStore(onSize, metrics);

/// Light or dark: the toolbar's choice in Storybook, `?theme=` in the whole app.
let scheme: "light" | "dark" = "light";
const schemes = new Set<() => void>();
export const getScheme = () => scheme;
export function setScheme(next: "light" | "dark") {
  if (scheme === next) return;
  scheme = next;
  schemes.forEach((f) => f());
}
export const onScheme = (f: () => void) => (schemes.add(f), () => void schemes.delete(f));

/// The phone's own screen, for what iOS draws over an app (sheets, alerts).
export const phoneRoot = (): HTMLElement => document.querySelector<HTMLElement>("[data-phone-root]") ?? document.body;
