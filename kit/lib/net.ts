// This page talks to nothing. Loaded first by Storybook's preview: remote pictures are
// answered from public/samples, and any request to another address fails here, before it leaves (the page's
// Content-Security-Policy refuses it as well).
// What an app reads from its environment: made-up values only (setup/<app>.tsx may add to them before it imports the app).
(globalThis as Record<string, unknown>).__PHONE_ENV__ ??= {};
(globalThis as Record<string, unknown>).__LIB_ENV__ ??= { NODE_ENV: "production" };
const base = new URL(".", location.href).href;
export const asset = (path: string) => new URL(path.replace(/^\//, ""), base).href;

// What the app's own server would say, made up: answer("/auth/status", { signedIn: false }) in setup/<app>.tsx or a story.
// An address may end in * . Anything not answered here comes back 404, and the checks fail on it.
type Reply = unknown | ((url: URL, init?: RequestInit) => unknown);
const answers = ((globalThis as { __LIB_ANSWERS__?: Map<string, { body: Reply; status: number }> }).__LIB_ANSWERS__ ??= new Map());
export const answer = (path: string, body: Reply, status = 200) => void answers.set(path, { body, status });
const answered = (url: string, init?: RequestInit) => {
  const u = new URL(url, location.href), hit = answers.get(u.pathname) ?? [...answers].find(([p]) => p.endsWith("*") && u.pathname.startsWith(p.slice(0, -1)))?.[1];
  if (!hit) return null;
  const body = typeof hit.body === "function" ? (hit.body as (url: URL, init?: RequestInit) => unknown)(u, init) : hit.body;
  // A function may give a promise: an answer that takes its time, or never comes.
  return body instanceof Promise ? body.then((b) => said(b, hit.status)) : said(body, hit.status);
};
const said = (body: unknown, status: number) => (body instanceof Response ? body : new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const PLAIN = /^(data:|blob:|about:)/;
export function local(url: string): string {
  if (!url || PLAIN.test(url)) return url;
  let u: URL;
  try { u = new URL(url, location.href); } catch { return url; }
  if (u.origin === location.origin) return /^\/(?!\/)/.test(url) && !url.startsWith(new URL(base).pathname) ? asset(url) : url;
  if (u.hostname === "example.invalid") return url.includes("broken") ? "data:image/png;base64,broken" : url;
  return asset(`samples/sample-${(hash(url) % 8) + 1}.svg`);
}

const flag = globalThis as { __LIB_NET__?: boolean };
if (!flag.__LIB_NET__) {
  flag.__LIB_NET__ = true;
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src")!;
  Object.defineProperty(HTMLImageElement.prototype, "src", { ...src, set(v: string) { src.set!.call(this, local(String(v))); } });
  const set = HTMLImageElement.prototype.setAttribute;
  HTMLImageElement.prototype.setAttribute = function (name: string, value: string) {
    set.call(this, name, name.toLowerCase() === "src" ? local(String(value)) : value);
  };
  const real = window.fetch.bind(window);
  const mine = (url: string) => PLAIN.test(url) || new URL(url, location.href).origin === location.origin;
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    const made = answered(url, init ?? (input instanceof Request ? input : undefined));
    return made ? Promise.resolve(made) : mine(url) ? real(input, init) : Promise.reject(new TypeError("This library makes no network calls"));
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]) {
    if (!mine(String(url))) throw new TypeError("This library makes no network calls");
    return (open as (...a: unknown[]) => void).call(this, method, url, ...rest);
  } as typeof open;
  const beacon = () => true;
  try { navigator.sendBeacon = beacon; } catch { /* read-only here */ }
  // A link in a sample goes nowhere: not out, and not to a page of the app's that isn't here.
  addEventListener("click", (e) => {
    const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
    if (!a || a.closest("[data-library-link]")) return;
    const href = a.getAttribute("href") ?? "";
    if (!href.startsWith("#") && !/iframe\.html|[?&](path|id)=/.test(href)) e.preventDefault();
  }, true);
  addEventListener("submit", (e) => e.preventDefault());
  window.open = () => null;
}


// An example drawn in a frame of its own opens in the page's look (lib/Container.tsx).
const framed = globalThis as { __LIB_FRAMED__?: boolean; __LIB_LOOK__?: string };
if (!framed.__LIB_FRAMED__) {
  framed.__LIB_FRAMED__ = true;
  const look = (v: string) => { const now = framed.__LIB_LOOK__; return now && /iframe\.html\?.*\bid=/.test(v) ? `${v.replace(/&globals=[^&]*/, "")}&globals=${now}` : v; };
  const src = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, "src")!;
  Object.defineProperty(HTMLIFrameElement.prototype, "src", { ...src, set(v: string) { src.set!.call(this, look(String(v))); } });
  const set = Element.prototype.setAttribute;
  HTMLIFrameElement.prototype.setAttribute = function (name: string, value: string) { set.call(this, name, name.toLowerCase() === "src" ? look(String(value)) : value); };
}
