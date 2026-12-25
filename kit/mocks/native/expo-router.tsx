// Expo Router's names over a small stack of our own: the app's real screens (setScreens hands them over), pushed
// and popped as the app asks. In a story with no stack, a move only says where it would have gone.
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ComponentType, type ReactElement, type ReactNode } from "react";

export type Href = string | { pathname: string; params?: Record<string, unknown> };
type Route = { key: string; name: string; params?: Record<string, string> };
type Listener = (e: unknown) => void;

let screens: Record<string, ComponentType> = {};
export const setScreens = (s: Record<string, ComponentType>) => void (screens = s);
let moved: (to: string) => void = () => {};
/// A story hears where a press would go.
export const onMove = (f: (to: string) => void) => void (moved = f);

let n = 0;
let routes: Route[] = [];
const heard = new Set<() => void>();
const listeners = new Map<string, Map<string, Set<Listener>>>();
const emit = (key: string, type: string, data?: object) => listeners.get(key)?.get(type)?.forEach((f) => f({ type, target: key, data, preventDefault() {} }));

function match(href: Href): Route | null {
  const text = typeof href === "string" ? href : `${href.pathname}?${new URLSearchParams(href.params as Record<string, string>)}`;
  const [path, query = ""] = text.replace(/^[a-z.]+:\/\//, "/").split("?", 2);
  const parts = path.split("/").filter(Boolean);
  const params: Record<string, string> = Object.fromEntries(new URLSearchParams(query));
  const key = `r${++n}`;
  if (!parts.length) return { key, name: "index", params };
  for (const name of Object.keys(screens)) {
    const want = name.replace(/\/index$/, "").split("/");
    if (want.length !== parts.length) continue;
    const got: Record<string, string> = {};
    if (want.every((w, i) => (/^\[(.+)\]$/.test(w) ? ((got[w.slice(1, -1)] = decodeURIComponent(parts[i])), true) : w === parts[i]))) return { key, name, params: { ...params, ...got } };
  }
  return null;
}
function set(next: Route[], after?: () => void) {
  const was = routes.at(-1), old = routes;
  routes = next;
  const top = routes.at(-1);
  heard.forEach((f) => f());
  if (was?.key === top?.key) return after?.();
  if (was) emit(was.key, "blur");
  setTimeout(() => {
    if (top) emit(top.key, "focus");
    const closing = next.length < old.length;
    for (const r of [top, was]) if (r) stackListeners.forEach((l) => { l.transitionStart?.({ target: r.key, data: { closing: r === was && closing } }); });
    if (top) emit(top.key, "transitionStart", { closing: false });
    setTimeout(() => {
      stackListeners.forEach((l) => l.transitionEnd?.({ target: top?.key, data: { closing: false } }));
      if (top) emit(top.key, "transitionEnd", { closing: false });
      after?.();
    }, 260);
  }, 0);
}
const stackListeners = new Set<Record<string, Listener | undefined>>();
const text = (h: Href) => (typeof h === "string" ? h : h.pathname);
export const router = {
  push(to: Href) { const r = match(to); if (r && routes.length) set([...routes, r]); else moved(text(to)); },
  navigate(to: Href) { router.push(to); },
  replace(to: Href) { const r = match(to); if (r && routes.length) set([...routes.slice(0, -1), r]); else moved(text(to)); },
  back() { if (routes.length > 1) set(routes.slice(0, -1)); else moved("back"); },
  dismiss(depth = 1) { set(routes.slice(0, Math.max(1, routes.length - depth))); },
  dismissAll() { if (routes.length) set(routes.slice(0, 1)); },
  dismissTo(to: Href) {
    const r = match(to);
    if (!r || !routes.length) return moved(text(to));
    const at = routes.findLastIndex((x) => x.name === r.name);
    set(at < 0 ? [...routes.slice(0, -1), r] : [...routes.slice(0, at), { ...routes[at], params: { ...routes[at].params, ...r.params } }]);
  },
  canGoBack: () => routes.length > 1,
  canDismiss: () => routes.length > 1,
  setParams(p: Record<string, string | undefined>) {
    const top = routes.at(-1);
    if (!top) return;
    const params = { ...top.params };
    for (const [k, v] of Object.entries(p)) if (v == null) delete params[k]; else params[k] = v;
    set([...routes.slice(0, -1), { ...top, params }]);
  },
  prefetch() {},
};
/// Opens the app on these screens, bottom first.
export function openAt(...to: string[]) { const r = to.map(match).filter((x): x is Route => !!x); routes = r; heard.forEach((f) => f()); }

const listen = (f: () => void) => (heard.add(f), () => void heard.delete(f));
const useRoutes = () => useSyncExternalStore(listen, () => routes);
const LONE: Route = { key: "story", name: "story", params: {} };
export const NavigationRouteContext = createContext<Route | undefined>(LONE);
export const useRoute = () => useContext(NavigationRouteContext) ?? LONE;
export const useLocalSearchParams = () => useRoute().params ?? {};
export const useGlobalSearchParams = useLocalSearchParams;
export const usePathname = () => {
  const top = useRoutes().at(-1);
  if (!top) return "/home";
  return `/${top.name}`.replace(/\/index$/, "").replace(/\[(\w+)\]/g, (_, k) => top.params?.[k] ?? "") || "/";
};
export const useSegments = () => useRoute().name.split("/");
export const useRouter = () => router;
export function useNavigation() {
  const { key } = useRoute();
  return useMemo(() => ({
    addListener(type: string, f: Listener) {
      const mine = listeners.get(key) ?? new Map<string, Set<Listener>>();
      listeners.set(key, mine);
      const set = mine.get(type) ?? new Set();
      mine.set(type, set);
      set.add(f);
      return () => void set.delete(f);
    },
    isFocused: () => !routes.length || routes.at(-1)?.key === key,
    canGoBack: () => routes.length > 1,
    goBack: () => router.back(),
    dispatch: () => router.back(),
    setOptions() {},
    getState: () => ({ routes, index: routes.length - 1 }),
    getParent: () => undefined,
  }), [key]);
}
export function useIsFocused() {
  const { key } = useRoute();
  const all = useRoutes();
  return !all.length || all.at(-1)?.key === key;
}
export function useFocusEffect(effect: () => void | (() => void)) {
  const focused = useIsFocused();
  useEffect(() => (focused ? effect() : undefined), [focused, effect]);
}
export const usePreventRemove = () => {};
export const useNavigationContainerRef = () => useMemo(() => ({ isReady: () => true, getRootState: () => ({ routes, index: routes.length - 1 }), current: null }), []);
export const useRootNavigationState = () => ({ key: "root" });
export function Redirect({ href }: { href: Href }) { useEffect(() => router.replace(href), []); return null; }
export const Slot = () => null;
export const Link = ({ children, href }: { children?: ReactNode; href: Href }) => <a href="#" onClick={(e) => { e.preventDefault(); router.push(href); }}>{children}</a>;

type StackProps = { children?: ReactNode; layout?: (p: { state: { routes: Route[]; index: number }; descriptors: Record<string, { render(): ReactElement; navigation: object }>; children: ReactNode }) => ReactElement; screenListeners?: (p: { navigation: object; route: Route }) => Record<string, Listener>; screenOptions?: unknown };
function StackView({ layout, screenListeners }: StackProps) {
  const all = useRoutes();
  const nav = useNavigation();
  useEffect(() => {
    if (!screenListeners) return;
    const mine = screenListeners({ navigation: { ...nav, getState: () => ({ routes, index: routes.length - 1 }) }, route: LONE });
    stackListeners.add(mine);
    return () => void stackListeners.delete(mine);
  }, []);
  const draw = useCallback((r: Route) => {
    const Screen = screens[r.name];
    return Screen ? <NavigationRouteContext.Provider value={r}><Screen /></NavigationRouteContext.Provider> : <></>;
  }, []);
  const descriptors = Object.fromEntries(all.map((r) => [r.key, { render: () => draw(r), navigation: { setOptions() {} } }]));
  // Lower screens stay mounted under the top one, as iOS keeps them.
  const drawn = (
    <div style={{ position: "absolute", inset: 0, overflow: "clip" }}>
      {all.map((r, i) => (
        <div key={r.key} className={i ? "phone-screen pushed" : "phone-screen"} inert={i !== all.length - 1} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", visibility: i >= all.length - 2 ? "visible" : "hidden" }}>{draw(r)}</div>
      ))}
    </div>
  );
  return layout ? layout({ state: { routes: all, index: all.length - 1 }, descriptors, children: drawn }) : drawn;
}
export const Stack = Object.assign(StackView, { Screen: () => null, Protected: ({ children }: { children?: ReactNode }) => <>{children}</> });
