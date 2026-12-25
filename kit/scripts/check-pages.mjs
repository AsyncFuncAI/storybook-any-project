// Opens every component page (docs) and the shell itself, as someone browsing would: no errors, nothing missing, nothing blank.
// node scripts/check-pages.mjs [site] [--jobs 4] [--theme light] [--shots dir] [--match text]
import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch } from "./browser.mjs";
import { LIB } from "./components.mjs";
import { serve } from "./serve.mjs";
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const jobs = Number(flag("--jobs", 4)), theme = flag("--theme", "light"), shots = flag("--shots", null), match = flag("--match", ""), base = flag("--base", "");
const site = resolve(LIB, args[0] ?? "dist/site"), { port, server } = await serve(site);
const root = `http://127.0.0.1:${port}/${base}`;
if (shots) mkdirSync(resolve(LIB, shots), { recursive: true });
const docs = Object.values(JSON.parse(readFileSync(join(site, base, "index.json"), "utf8")).entries).filter((e) => e.type === "docs" && e.id.includes(match));
const titles = new Set(docs.map((d) => d.id));
const work = [...docs.map((d) => ({ name: d.id, url: `iframe.html?id=${d.id}&viewMode=docs&globals=theme:${theme}`, wait: 2500 })), ...(match ? [] : ["", `?path=/docs/${docs[0]?.id}`, `?path=/docs/${docs.at(-1)?.id}&globals=theme:dark`, "?path=/story/overview-coverage--every-component"].map((q, i) => ({ name: `shell-${i}`, url: `index.html${q}`, wait: 6000 })))];
const total = work.length, b = await launch(); let bad = 0; const dead = new Set();
await Promise.all(Array.from({ length: jobs }, async () => { while (work.length) {
  const one = work.shift(), p = await b.newPage({ viewport: { width: 1280, height: 900 } }), wrong = new Set();
  p.on("pageerror", (e) => wrong.add(String(e.stack ?? e).slice(0, 260))); p.on("console", (m) => m.type() === "error" && wrong.add(m.text().slice(0, 260)));
  p.on("response", (r) => r.status() >= 400 && wrong.add(`missing ${r.url().slice(root.length)}`)); p.on("request", (r) => { if (!/^(data|blob|about):/.test(r.url()) && !r.url().startsWith(root)) wrong.add(`left the page: ${r.url().slice(0, 140)}`); });
  try {
    await p.goto(root + one.url); await p.waitForFunction(() => document.querySelector(".lib-page h1, .lib-page .lede, #storybook-preview-iframe"), null, { timeout: 30000 }); await p.waitForTimeout(one.wait);
    for (const href of await p.evaluate(() => [...document.querySelectorAll("a[data-library-link]")].map((a) => a.getAttribute("href")))) { const id = /\/docs\/([\w-]+)/.exec(href)?.[1]; if (id && !titles.has(id) && !match) dead.add(`${one.name} -> ${id}`); }
    if (shots) await p.screenshot({ path: join(resolve(LIB, shots), `${one.name}.png`) });
  } catch (e) { wrong.add(String(e).slice(0, 200)); }
  await p.close(); if (wrong.size) { bad++; console.log(`FAIL ${one.name}\n  ${[...wrong].join("\n  ")}`); }
} }));
await b.close(); server.close();
for (const d of dead) console.log(`dead link: ${d}`);
console.log(`${total} pages, ${bad} failed, ${dead.size} dead links`); process.exit(bad || dead.size ? 1 : 0);
