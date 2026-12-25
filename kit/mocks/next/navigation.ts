// next/navigation and next/router for a page with no server behind it. A story says where it is with
// place("/projects/1", { id: "1" }, "tab=usage").
import { useSyncExternalStore } from "react";

let at = { path: "/", params: {} as Record<string, string | string[]>, search: "" };
const heard = new Set<() => void>();
const tell = (f: () => void) => (heard.add(f), () => void heard.delete(f));
export function place(path: string, params: Record<string, string | string[]> = {}, search = "") { at = { path, params, search }; heard.forEach((f) => f()); }
export const go = (to: unknown) => { const u = new URL(typeof to === "string" ? to : String((to as { pathname?: string })?.pathname ?? "/"), "https://app.example"); place(u.pathname, at.params, u.search.slice(1)); };
const useAt = () => useSyncExternalStore(tell, () => at);

const router = { push: go, replace: go, prefetch: async () => {}, refresh() {}, back() {}, forward() {}, reload() {}, events: { on() {}, off() {}, emit() {} } };
export const useRouter = () => { const a = useAt(); return Object.assign(router, { pathname: a.path, asPath: a.path, query: a.params, isReady: true }); };
export const usePathname = () => useAt().path;
export const useParams = () => useAt().params;
export const useSearchParams = () => { const { search } = useAt(); return new URLSearchParams(search); };
export const useSelectedLayoutSegment = () => useAt().path.split("/").filter(Boolean).at(-1) ?? null;
export const useSelectedLayoutSegments = () => useAt().path.split("/").filter(Boolean);
export const redirect = go, permanentRedirect = go;
export const notFound = () => { throw new Error("notFound() was called"); };
export const useServerInsertedHTML = () => {};

const Router = router;
export default Router;
