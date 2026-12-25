// What every component's page says. A story file calls about({...}) in its meta's parameters; the page, the surface
// labels, the coverage check (scripts/coverage.mjs reads `covers` and `parts` as written) and the controls follow.

import library from "../generated/library.json";
/// A surface's id in library.config.mjs, or "captured": a picture of the real app, for what a browser can't draw.
export type Surface = string;
type Says = { app: string; name: string; says: string; width?: number };
export const SURFACES: Record<Surface, Says> = { ...(library.surfaces as Record<string, Says>), captured: { app: "", name: "Captured", says: "Captured from the running app" } };
/// The app a page belongs to: a page holds one app's styles at a time.
export const appOf = (a?: About) => a?.surfaces.map((s) => SURFACES[s]?.app).find(Boolean);
/// True where a page is a phone's width or less.
const small = (s: Surface) => (SURFACES[s]?.width ?? 9999) <= 480 && library.apps.find((a) => a.id === SURFACES[s]?.app)?.kind !== "native";

export type About = {
  /// One or two sentences: what it is for.
  purpose: string;
  surfaces: Surface[];
  /// "web/components/Button.tsx#Button": what these stories show on its own. The first one gives the props table and controls.
  covers: string[];
  /// Components seen inside the ones above: { "web/X.tsx#Y": "web/Z.tsx#Z" } reads "part of Z".
  parts?: Record<string, string>;
  /// What the keys do, as you saw them do it.
  keyboard?: string[];
  /// Names, roles, focus and motion, as you checked them.
  accessibility?: string[];
  /// A word on a prop, by its name.
  props?: Record<string, string>;
  /// Other pages, by their story title.
  related?: string[];
  /// Anything a reader should know (a stand-in, a difference between surfaces).
  notes?: string[];
};

export type Look = {
  /// Draws over the whole window (a sheet, a menu on the page's body): the docs page gives it a frame of its own.
  overlay?: boolean;
  /// The stage's width in px (default: as wide as it likes, up to 760).
  width?: number;
  /// The stage's height, for something that fills its parent (or the docs frame of an overlay).
  height?: number;
  /// No padding round it.
  bare?: boolean;
  /// The parents its styles expect, as class names, outermost first ("settings>pane-body").
  inside?: string;
  /// React Native: "none" for a story that brings its own frame; "screen" is the whole phone; "piece" (the default) is a phone as tall as the component.
  phone?: "screen" | "piece" | "none";
};

export function about(a: About & { look?: Look }) {
  const { look = {}, ...rest } = a;
  const only = rest.surfaces.every(small);
  return {
    about: rest,
    look,
    ...(only ? { viewport: { value: "phone", isRotated: false } } : {}),
    docs: { story: look.overlay || only ? { inline: false, iframeHeight: (look.height ?? 620) + (library.apps.some((x) => x.kind === "native" && x.id === appOf(rest)) ? 130 : 40) } : { inline: true, autoplay: true } },
  };
}
