// What Tab reaches in every page's first example, pressed for real on the built site: generated/keys.json, which the pages show.
// node scripts/measure-keys.mjs [site]
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch } from "./browser.mjs";
import { LIB } from "./components.mjs";
import { serve } from "./serve.mjs";
const site = resolve(LIB, process.argv[2] ?? "dist/site"), { port, server } = await serve(site);
const seen = new Set(), work = Object.values(JSON.parse(readFileSync(join(site, "index.json"), "utf8")).entries).filter((e) => e.type === "story" && !/^(Overview|Foundations|End-to-end)/.test(e.title) && !/captured/.test(e.title) && !seen.has(e.title) && seen.add(e.title));
const b = await launch(), out = {}, MOST = 10;
await Promise.all(Array.from({ length: 4 }, async () => { while (work.length) {
  const s = work.shift(), p = await b.newPage({ viewport: { width: 1180, height: 900 } });
  try {
    await p.goto(`http://127.0.0.1:${port}/iframe.html?id=${s.id}&viewMode=story`);
    await p.waitForFunction(() => document.body.dataset.shown === "true", null, { timeout: 20000 });
    const framed = await p.locator("iframe").count();
    await p.waitForTimeout(framed ? 7000 : 1500);
    if (framed) { delete out[s.id]; continue; }
    const list = [];
    for (let i = 0; i < 40 && list.length <= MOST; i++) {
      await p.keyboard.press("Tab");
      const got = await p.evaluate(() => {
        let e = document.activeElement; while (e?.shadowRoot?.activeElement) e = e.shadowRoot.activeElement;
        if (!e || e === document.body) return null;
        const at = e.dataset.libTab ? "again" : ((e.dataset.libTab = "1"), "new"); if (at === "again") return "again";
        const role = e.getAttribute("role") ?? { BUTTON: "button", A: "link", TEXTAREA: "field", SELECT: "choice", SUMMARY: "button", VIDEO: "video", AUDIO: "sound", IFRAME: "frame" }[e.tagName] ?? (e.tagName === "INPUT" ? ({ checkbox: "tick box", radio: "choice", file: "file picker", search: "field" }[e.type] ?? "field") : "area");
        const by = e.getAttribute("aria-labelledby"), name = (e.getAttribute("aria-label") || (by && by.split(" ").map((i) => document.getElementById(i)?.textContent).join(" ")) || e.labels?.[0]?.textContent || (/^(INPUT|TEXTAREA)$/.test(e.tagName) ? e.placeholder : e.textContent) || e.title || "").replace(/\s+/g, " ").trim();
        return `${name.length > 44 ? `${name.slice(0, 42).trim()}…` : name || "no name"} (${role})`;
      });
      if (!got || got === "again") break;
      list.push(got);
    }
    out[s.id] = list.length > MOST ? [...list.slice(0, MOST), "and more"] : list;
  } catch (e) { console.log(`skipped ${s.id}: ${String(e).slice(0, 120)}`); }
  await p.close();
} }));
await b.close(); server.close();
writeFileSync(join(LIB, "generated/keys.json"), `${JSON.stringify(Object.fromEntries(Object.entries(out).sort()), null, 1)}\n`);
console.log(`${Object.keys(out).length} pages measured, ${Object.values(out).filter((l) => !l.length).length} take no keys`);
