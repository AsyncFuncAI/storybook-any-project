// Walks every walk-through to its end with its own Next button, at 1440 and at 390 wide. node scripts/check-flows.mjs [site] [--match text] [--shots dir] [--widths 1440,390]
import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch } from "./browser.mjs";
import { LIB } from "./components.mjs";
import { serve } from "./serve.mjs";
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const match = flag("--match", "").split(","), shots = resolve(LIB, flag("--shots", "shots/flows")), widths = flag("--widths", "1440,390").split(",").map(Number), jobs = Number(flag("--jobs", 3)), theme = flag("--theme", "light"), hand = args.includes("--by-hand") && !!args.splice(args.indexOf("--by-hand"), 1);
// --by-hand: a real mouse on the ringed control, real keys in a ringed field, and Next never pressed.
const site = resolve(LIB, args[0] ?? "dist/site"), { port, server } = await serve(site);
mkdirSync(shots, { recursive: true });
const work = Object.values(JSON.parse(readFileSync(join(site, "index.json"), "utf8")).entries).filter((e) => e.type === "story" && e.title.startsWith("End-to-end flows/") && match.some((m) => e.id.includes(m))).flatMap((e) => widths.map((w) => ({ id: e.id, w })));
const total = work.length, b = await launch(); let bad = 0;
await Promise.all(Array.from({ length: jobs }, async () => { while (work.length) {
  const { id, w } = work.shift(), p = await b.newPage({ viewport: { width: w, height: 900 } }), errors = [];
  p.on("pageerror", (e) => errors.push(String(e).slice(0, 200))); p.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
  await p.goto(`http://127.0.0.1:${port}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
  let last = "", step = 0;
  for (let i = 0; i < 12; i++) {
    const s = await p.waitForFunction(() => { const f = document.querySelector(".flow"); return f && ["ready", "done", "stuck"].includes(f.dataset.status) ? `${f.dataset.status} ${f.dataset.step}` : null; }, null, { timeout: 45000 }).then((h) => h.jsonValue(), () => "never opened");
    [last, step] = s.split(" ");
    await p.waitForTimeout(400); await p.screenshot({ path: join(shots, `${id}-${w}-${step}-${last}.png`), fullPage: true });
    if (last !== "ready") break;
    if (hand) {
      const f = p.frames().find((x) => /bare=1/.test(x.url())), ring = f.locator("[data-walk]").last();
      await ring.waitFor({ timeout: 8000 }).catch(() => {});
      const writes = await ring.evaluate((e) => /^(INPUT|TEXTAREA)$/.test(e.tagName)).catch(() => false);
      if (writes) { await ring.focus(); await p.keyboard.type((await ring.getAttribute("type")) === "email" ? "sam@example.com" : "Friday at 7", { delay: 40 }); await p.waitForTimeout(500); await p.keyboard.press("Enter").catch(() => {}); await p.waitForTimeout(400); if ((await p.evaluate(() => document.querySelector(".flow").dataset.status)) === "ready") { const b2 = f.locator("button.primary, .wm-send").last(); await p.locator(".flow-says").click().catch(() => {}); await ring.blur().catch(() => {}); void b2; } }
      else await ring.click({ timeout: 6000 }).catch((e) => errors.push(`ring: ${String(e).slice(0, 160)}`));
    } else await p.click(".flow-next"); await p.waitForFunction((n) => { const f = document.querySelector(".flow"); return f.dataset.status !== "doing" && (f.dataset.step !== n || f.dataset.status !== "ready"); }, step, { timeout: hand ? 20000 : 45000 }).catch(() => {});
    if (hand && (await p.evaluate(() => document.querySelector(".flow").dataset.step)) === step) { last = "did not move"; break; }
  }
  const ok = last === "done" && !errors.length; if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${id} ${w}: ${last} at step ${step}${errors.length ? `, ${[...new Set(errors)].join("; ")}` : ""}`);
  await p.close();
} }));
await b.close(); server.close(); console.log(`${total} walks, ${bad} failed`); process.exit(bad ? 1 : 0);
