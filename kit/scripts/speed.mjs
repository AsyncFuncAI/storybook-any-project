// The last step of a build: makes the folder quick to browse. node scripts/speed.mjs [site]
// 1. Big PNGs become WebP at the same size in pixels.
// 2. Each page asks at once for every file it will need, instead of finding them one after another. Which files those
//    are is measured: one story of every distinct set is opened and what it asks for is written down.
// 3. A service worker (sw.js) keeps the files in the reader's browser, and fetches the rest while they read. Many
//    hosts have a file checked with the server on every use, about 100 checks a component; from the worker there are none.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import sharp from "sharp";
import { launch } from "./browser.mjs";
import { LIB } from "./components.mjs";
import { serve } from "./serve.mjs";
const site = resolve(LIB, process.argv[2] ?? "dist/site");
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const read = (f) => readFileSync(join(site, f), "utf8"), write = (f, t) => writeFileSync(join(site, f), t);
if (existsSync(join(site, "sw.js"))) { console.error("speed: this folder has been through here already"); process.exit(1); }

// 1. Pictures. Hashed names only: nothing else can be asking for them.
const renamed = new Map(); let before = 0, after = 0;
await Promise.all(walk(join(site, "assets")).filter((f) => /-[\w-]{8}\.png$/.test(f) && statSync(f).size > 40_000).map(async (f) => {
  const small = await sharp(f).webp({ quality: 90, alphaQuality: 100, effort: 5, smartSubsample: true }).toBuffer(), was = statSync(f).size;
  if (small.length > was * 0.8) return;
  before += was; after += small.length;
  writeFileSync(f.replace(/png$/, "webp"), small); renamed.set(basename(f), basename(f).replace(/png$/, "webp"));
}));
for (const f of walk(site)) if (/\.(js|css|html|json)$/.test(f)) { const t = readFileSync(f, "utf8"), n = t.replace(/[\w.-]+\.png\b/g, (name) => renamed.get(name) ?? name); if (n !== t) writeFileSync(f, n); }
for (const old of renamed.keys()) rmSync(join(site, "assets", old));

// 2. What each page needs.
const entries = Object.values(JSON.parse(read("index.json")).entries);
const base = walk(join(site, "assets")).map((f) => readFileSync(f, "utf8").includes('"./stories/') && f.endsWith(".js") ? readFileSync(f, "utf8") : null).find(Boolean);
const at = base?.indexOf("m.f=[") ?? -1, listed = at < 0 ? [] : JSON.parse(base.slice(at + 4, base.indexOf("]", at) + 1));
const deps = new Map([...(base ?? "").matchAll(/"(\.\/stories\/[^"]+)":\(\)=>\w+\(\(\)=>import\(`([^`]*)`\)\.then\([^[]*?__vite__mapDeps\(\[([\d,]*)\]\)/g)].map((m) => [m[1], [m[2], ...m[3].split(",").filter(Boolean).map((i) => listed[i])]]));
const pageOf = (id) => id.replace(/--.*$/, "");
const setOf = (e) => `${(deps.get(e.importPath) ?? [e.importPath]).join()}|${/\.native\./.test(e.importPath)}`;
const sets = new Map();
for (const e of entries.filter((e) => e.type === "story")) if (!sets.has(setOf(e))) sets.set(setOf(e), e);
const { port, server } = await serve(site), browser = await launch(), root = `http://127.0.0.1:${port}/`;
const code = (u) => /^(sb-manager|sb-addons)\/.*\.js$/.test(u) || /^assets\/.*\.(js|css)$/.test(u) && !/^assets\/axe-/.test(u);
async function asked(url, ready) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }), got = new Set();
  // Its own requests only: a story in a frame has a page, and a list, of its own.
  page.on("request", (r) => { const u = r.url().slice(root.length); if (r.frame() === page.mainFrame() && r.url().startsWith(root) && code(u)) got.add(u); });
  await page.goto(root + url); await page.waitForFunction(ready, null, { timeout: 30_000 }); await page.waitForTimeout(700); await page.close();
  return [...got];
}
const needs = new Map(), todo = [...sets];
await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) { const [key, e] = todo.shift(); needs.set(key, await asked(`iframe.html?id=${e.id}&viewMode=story`, () => document.body.dataset.shown === "true")); } }));
const shell = await asked(`index.html?path=/docs/${pageOf(entries[0].id)}--docs`, () => !!document.querySelector("#storybook-preview-iframe"));
await browser.close(); server.close();

// index.html and iframe.html name their own files already; a hint for one of those again is harmless.
const files = [...new Set([...needs.values()].flat())].sort(), lists = [], pages = {}, seen = new Map();
for (const e of entries) { const l = (needs.get(setOf(e)) ?? []).map((f) => files.indexOf(f)).sort((a, b) => a - b), k = l.join(); if (!l.length) continue; if (!seen.has(k)) { seen.set(k, lists.length); lists.push(l); } pages[pageOf(e.id)] = seen.get(k); }
const hint = `(f)=>{const l=document.createElement("link"),c=/css$/.test(f);l.rel=c?"preload":"modulepreload";if(c)l.as="style";l.crossOrigin="";l.href="./"+f;document.head.append(l)}`;
const early = `<link rel="preload" href="./index.json" as="fetch" crossorigin />\n<script>(()=>{const f=${JSON.stringify(files)},s=${JSON.stringify(lists)},p=${JSON.stringify(pages)};const id=(new URLSearchParams(location.search).get("id")||"").replace(/--.*$/,"");(s[p[id]]||[]).map((i)=>f[i]).forEach(${hint})})()</script>`;
const head = (f, add) => write(f, read(f).replace(/<\/title>/i, (m) => `${m}\n${add}`));
head("iframe.html", early);

// The small script both pages start with goes inside them: as a file, everything waited for it.
if (existsSync(join(site, "names.js"))) {
  const names = read("names.js").trim();
  for (const f of ["index.html", "iframe.html"]) write(f, read(f).replace('<script src="./names.js"></script>', () => `<script>${names}</script>`));
  rmSync(join(site, "names.js"));
}
head("index.html", `${shell.map((f) => `<link rel="modulepreload" href="./${f}" />`).join("\n")}\n<link rel="preload" href="./index.json" as="fetch" crossorigin />`);

// 3. The worker. Its version is the folder's own words, so a new publish is a new worker.
head("index.html", `<script>(()=>{const w=navigator.serviceWorker;if(!w)return;const had=!!w.controller;let once=false;
w.addEventListener("controllerchange",()=>{if(had&&!once){once=true;location.reload()}});
w.register("./sw.js").catch(()=>{});
addEventListener("load",()=>setTimeout(()=>{if(!navigator.connection?.saveData)w.ready.then((r)=>r.active?.postMessage("warm"))},1500))})()</script>`);
const often = new Map(); for (const l of needs.values()) for (const f of l) often.set(f, (often.get(f) ?? 0) + 1);
const all = walk(site).map((f) => relative(site, f)).sort();
const core = ["iframe.html", "index.json", "names.json"].filter((f) => all.includes(f));
const warm = all.filter((f) => /\.(js|css|woff2|ttf)$/.test(f) && !core.includes(f) && !/assets\/axe-/.test(f)).sort((a, b) => (often.get(b) ?? 0) - (often.get(a) ?? 0));
const hash = createHash("sha256"); for (const f of all) hash.update(f).update(readFileSync(join(site, f)));
write("sw.js", `// Keeps the library's files in the reader's browser (scripts/speed.mjs).
const NAME = "library-${hash.digest("hex").slice(0, 12)}", CORE = ${JSON.stringify(core)}, WARM = ${JSON.stringify(warm)};
const HERE = new URL("./", self.location).href, coming = new Map(), how = { ignoreSearch: true, ignoreVary: true };
const get = (f) => { if (!coming.has(f)) coming.set(f, (async () => { const c = await caches.open(NAME), has = await c.match(HERE + f, how); if (has) return has; const r = await fetch(HERE + f, { cache: "no-cache" }); if (r.status === 200 && !r.redirected) await c.put(HERE + f, r.clone()).catch(() => {}); return r; })().finally(() => coming.delete(f))); return coming.get(f).then((r) => r.clone()); };
self.addEventListener("install", (e) => e.waitUntil(Promise.all(CORE.map((f) => get(f).then((r) => { if (r.status !== 200) throw new Error(f); }))).then(() => self.skipWaiting())));
// The version before this one stays, for a page still open on it.
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("library-") && n !== NAME).slice(0, -1).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("message", (e) => { if (e.data !== "warm") return; const left = [...WARM]; e.waitUntil(Promise.all(Array.from({ length: 12 }, async () => { while (left.length) await get(left.shift()).catch(() => {}); }))); });
self.addEventListener("fetch", (e) => {
  const { request: q } = e, url = q.url.split(/[?#]/)[0];
  if (q.method !== "GET" || !url.startsWith(HERE) || q.headers.has("range")) return;
  const f = decodeURIComponent(url.slice(HERE.length));
  if (f === "sw.js") return;
  // The front page always comes from the server. If the Site is gone or closed, so is everything kept here.
  if (f === "" || f === "index.html") return e.respondWith(fetch(q).then(async (r) => { if ([401, 403, 404, 410].includes(r.status)) { for (const n of await caches.keys()) await caches.delete(n); await self.registration.unregister(); } return r; }));
  if (/\\.(mp4|wav|m4a|flac|pdf)$/.test(f)) return;
  e.respondWith(get(f).then(async (r) => (r.status === 404 && (await caches.match(HERE + f, how))) || r));
});
`);
console.log(`speed: ${renamed.size} pictures ${(before / 1e6).toFixed(1)} to ${(after / 1e6).toFixed(1)} MB; ${sets.size} sets measured, ${lists.length} lists, ${Object.keys(pages).length} pages; ${warm.length} files kept, ${shell.length} files asked for early by the shell`);
