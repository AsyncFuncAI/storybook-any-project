// Opens stories the way a visitor would and fails on anything wrong: page errors, console errors, missing files, broken
// pictures, blank frames. node scripts/check-stories.mjs [site] [--match text,text] [--themes light,dark] [--shots dir]
// [--warm] (through the service worker, as on a second visit) [--part 1/4] [--width 1100] [--surface id] [--jobs 4] [--axe] [--sheet]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import sharp from "sharp";
import config from "../library.config.mjs";
import { launch } from "./browser.mjs";
import { LIB } from "./components.mjs";
import { montage } from "./montage.mjs";
import { serve } from "./serve.mjs";
const args = process.argv.slice(2);
const has = (n) => { const i = args.indexOf(n); return i >= 0 && !!args.splice(i, 1); };
const flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const warm = has("--warm"), axe = has("--axe"), sheet = has("--sheet"), quiet = has("--quiet");
const match = flag("--match", "").split(",").filter(Boolean), themes = flag("--themes", config.apps.some((a) => (a.dark ?? "none") !== "none") ? "light,dark" : "light").split(","), shots = flag("--shots", null);
const [part, parts] = flag("--part", "1/1").split("/").map(Number), width = Number(flag("--width", 1100)), jobs = Number(flag("--jobs", 4));
const surface = flag("--surface", "");
const site = resolve(LIB, args[0] ?? "dist/site");
const { port, server } = await serve(site);
const index = JSON.parse(readFileSync(join(site, "index.json"), "utf8")).entries;
const wanted = Object.values(index).filter((e) => e.type === "story" && (!match.length || match.some((m) => e.id.includes(m))));
// Surfaces no wider than a phone are opened at a phone's size.
const small = new Set(Object.values(config.surfaces).filter((x) => x.width && x.width <= 480 && config.apps.find((a) => a.id === x.app)?.kind !== "native").map((x) => x.name));
const work = wanted.flatMap((e) => themes.map((t) => ({ ...e, theme: t }))).filter((_, i) => i % parts === part - 1);
const dir = shots ? resolve(LIB, shots) : null;
if (dir) mkdirSync(dir, { recursive: true });
const browser = await launch();
// One reader, who has been here before: the worker answers.
const reader = warm ? await browser.newContext() : null;
if (reader) { const p = await reader.newPage(); await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 }); await p.waitForTimeout(8000); await p.close(); }
const failed = [], a11y = {};
const files = [];
const axeSource = axe ? readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8") : "";

async function open(s, page) {
  const wrong = new Set();
  const heard = (m) => { if (m.type() === "error" && !/^Failed to load resource/.test(m.text())) wrong.add(`console: ${m.text().slice(0, 260)}`); };
  const threw = (e) => wrong.add(`error: ${String(e.stack ?? e).slice(0, 360)}`);
  const answered = (r) => { if (r.status() >= 400) wrong.add(`missing: ${r.url().replace(`http://127.0.0.1:${port}/`, "")}`); };
  const asked = (r) => { const u = r.url(); if (!u.startsWith(`http://127.0.0.1:${port}/`) && !/^(data|blob|about):/.test(u)) wrong.add(`left the page: ${u.slice(0, 160)}`); };
  page.on("console", heard); page.on("pageerror", threw); page.on("response", answered); page.on("request", asked);
  const phone = small.has(s.title.split("/")[1]);
  await page.setViewportSize({ width: phone ? 390 : width, height: phone ? 780 : 900 });
  const globals = [`theme:${s.theme}`, ...(surface ? [`surface:${surface}`] : [])].join(";");
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${s.id}&viewMode=story&globals=${globals}`, { waitUntil: "load" });
  await page.waitForFunction(() => document.body.dataset.shown === "true" || document.body.classList.contains("sb-show-errordisplay"), null, { timeout: 20000 }).catch(() => wrong.add("never drew"));
  const framed = await page.evaluate(() => { document.querySelectorAll("iframe").forEach((f) => (f.loading = "eager")); return document.querySelectorAll("iframe").length; });
  await page.waitForTimeout(framed ? 7000 : 900);
  if (await page.evaluate(() => document.body.classList.contains("sb-show-errordisplay"))) wrong.add(`story error: ${(await page.locator("#error-message").textContent().catch(() => ""))?.slice(0, 300)}`);
  for (const f of page.frames()) {
    const broken = await f.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute("src") && !i.src.includes("base64,broken") && i.getClientRects().length).map((i) => i.src.slice(-90))).catch(() => []);
    broken.forEach((b) => wrong.add(`broken picture: ${b}`));
  }
  const tall = await page.evaluate(() => Math.min(2400, Math.max(300, Math.ceil(document.querySelector("#storybook-root")?.getBoundingClientRect().bottom ?? 0), document.querySelector(".veil, .settings, [role=dialog]") || [...document.querySelectorAll("body *")].some((e) => getComputedStyle(e).position === "fixed" && !e.closest(".sb-wrapper") && e.getClientRects().length && e.getBoundingClientRect().height >= innerHeight) ? 700 : 0)));
  const shot = await page.screenshot({ clip: { x: 0, y: 0, width: phone ? 390 : width, height: Math.max(tall, 300) }, fullPage: true });
  // Under the label: one flat colour is a blank story.
  const { channels } = await sharp(shot).extract({ left: 0, top: 48, width: phone ? 390 : width, height: Math.max(tall, 300) - 48 }).stats();
  if (channels.slice(0, 3).every((c) => c.stdev < 0.6)) wrong.add("blank");
  if (dir) { const f = join(dir, `${s.id}--${s.theme}.png`); writeFileSync(f, shot); files.push(f); }
  if (axe && s.theme === "light") {
    await page.evaluate(axeSource);
    const v = await page.evaluate(() => window.axe.run({ include: [["body"]], exclude: [[".sb-wrapper"], [".lib-label"]] }, { resultTypes: ["violations"], runOnly: ["wcag2a", "wcag2aa"], iframes: false }).then((r) => r.violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, at: x.nodes[0].target.join(" ").slice(0, 120) }))));
    if (v.length) a11y[s.id] = v;
  }
  page.off("console", heard); page.off("pageerror", threw); page.off("response", answered); page.off("request", asked);
  return [...wrong];
}
let done = 0;
await Promise.all(Array.from({ length: Math.min(jobs, work.length) }, async () => {
  while (work.length) {
    const s = work.shift();
    const page = await (reader ?? browser).newPage();
    let wrong;
    try { wrong = await open(s, page); } catch (e) { wrong = [`check: ${String(e).slice(0, 300)}`]; }
    await page.close().catch(() => {});
    done++;
    if (wrong.length) { failed.push({ id: s.id, theme: s.theme, wrong }); if (!quiet) console.log(`FAIL ${s.id} (${s.theme})\n  ${wrong.join("\n  ")}`); }
  }
}));
await browser.close(); server.close();
if (dir && sheet) { files.sort(); for (let i = 0; i < files.length; i += 12) { const f = join(dir, `sheet-${String(i / 12 + 1).padStart(2, "0")}.png`); await montage(f, files.slice(i, i + 12), { cols: 4, w: 460, max: 700 }); console.log(f); } }
if (dir) writeFileSync(join(dir, `result-${part}.json`), JSON.stringify({ opened: done, failed, a11y }, null, 1));
if (axe) for (const [id, v] of Object.entries(a11y)) console.log(`a11y ${id}: ${v.map((x) => `${x.id} (${x.impact}, ${x.n}) ${x.at}`).join("; ")}`);
console.log(`${done} opened, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
