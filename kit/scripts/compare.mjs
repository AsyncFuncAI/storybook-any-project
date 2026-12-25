// A component here against the same one in the running app: every element's box and the styles that show, with a picture of both.
// node scripts/compare.mjs <story id> <selector here> <address in the running app> <selector there>
//   [--site dist/site] [--width 1100] [--theme light] [--cookie "name=value"] [--press "words or selector in the app"]
// It only looks at pages: run the app itself with made-up data, never against a live account.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { launch } from "./browser.mjs";
import { LIB } from "./components.mjs";
import { serve } from "./serve.mjs";
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const site = resolve(LIB, flag("--site", "dist/site")), width = Number(flag("--width", 1100)), theme = flag("--theme", "light"), cookie = flag("--cookie", null), press = flag("--press", null);
const [id, here, address, there] = args;
if (!there) { console.error('node scripts/compare.mjs <story id> <selector here> <address in the running app> <selector there>'); process.exit(2); }
const index = JSON.parse(readFileSync(join(site, "index.json"), "utf8")).entries;
if (!index[id]) { console.error(`No story ${id} in ${site}`); process.exit(2); }
const STYLES = ["color", "backgroundColor", "backgroundImage", "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "textTransform", "textAlign", "display", "flexDirection", "alignItems", "justifyContent", "gap", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "marginTop", "marginBottom", "borderTopWidth", "borderTopStyle", "borderTopColor", "borderTopLeftRadius", "boxShadow", "opacity", "textDecorationLine"];
const { port, server } = await serve(site), browser = await launch();
const look = async (url, selector, cookies) => {
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: "reduce" });
  if (cookies) await context.addCookies(cookies.split(/;\s*/).map((c) => ({ name: c.slice(0, c.indexOf("=")), value: c.slice(c.indexOf("=") + 1), url: new URL(url).origin })));
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load" });
  if (cookies !== undefined && press) await (/^[#.[]/.test(press) ? page.locator(press) : page.getByText(press, { exact: true })).first().click();
  const at = page.locator(selector).first();
  await at.waitFor({ state: "visible", timeout: 20000 }).catch(() => { console.error(`Nothing to see at ${selector} on ${new URL(url).pathname}`); process.exit(2); });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const list = await at.evaluate((root, names) => {
    const from = root.getBoundingClientRect(), out = [];
    const walk = (e, path) => {
      const css = getComputedStyle(e), r = e.getBoundingClientRect();
      if (css.display === "none") return;
      const words = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join(" ").trim().slice(0, 30);
      out.push({ path, words, box: [r.x - from.x, r.y - from.y, r.width, r.height].map((n) => Math.round(n * 2) / 2), css: Object.fromEntries(names.map((n) => [n, css[n]])) });
      [...e.children].forEach((c, i) => walk(c, `${path} > ${c.tagName.toLowerCase()}:${i + 1}`));
    };
    walk(root, root.tagName.toLowerCase());
    return out;
  }, STYLES);
  const shot = await at.screenshot();
  await context.close();
  return { list, shot };
};
const a = await look(`http://127.0.0.1:${port}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`, here), b = await look(address, there, cookie);
await browser.close(); server.close();
// Told by their place in the tree: one more or one less shows up as such.
const mine = new Map(a.list.map((e) => [e.path, e])), theirs = new Map(b.list.map((e) => [e.path, e])), said = [];
for (const [path, e] of theirs) {
  const m = mine.get(path), name = `${path}${e.words ? ` "${e.words}"` : ""}`;
  if (!m) { said.push(`${name}: only in the app`); continue; }
  const off = STYLES.filter((n) => m.css[n] !== e.css[n]).map((n) => `${n} ${m.css[n]} (app: ${e.css[n]})`);
  if (m.box.some((n, i) => Math.abs(n - e.box[i]) > 1)) off.unshift(`box ${m.box.join(" ")} (app: ${e.box.join(" ")})`);
  if (off.length) said.push(`${name}: ${off.join("; ")}`);
}
for (const [path] of mine) if (!theirs.has(path)) said.push(`${path}: only here`);
const dir = join(LIB, "shots/compare"), [l, r] = [await sharp(a.shot).metadata(), await sharp(b.shot).metadata()];
mkdirSync(dir, { recursive: true });
await sharp({ create: { width: l.width + r.width + 24, height: Math.max(l.height, r.height), channels: 3, background: "#d8d8d2" } }).composite([{ input: a.shot, left: 0, top: 0 }, { input: b.shot, left: l.width + 24, top: 0 }]).png().toFile(join(dir, `${id}.png`));
writeFileSync(join(dir, `${id}.txt`), `${said.join("\n")}\n`);
said.slice(0, 40).forEach((s) => console.log(s));
console.log(`${theirs.size} elements in the app, ${mine.size} here, ${said.length} differ. Library left, app right: shots/compare/${id}.png`);
process.exit(said.length ? 1 : 0);
