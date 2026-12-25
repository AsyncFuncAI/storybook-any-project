// What an app's styles are made of, counted from its source: generated/foundations.json (extract.mjs calls it).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { APPS, LIB, walk } from "./components.mjs";
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const tally = (list) => { const m = new Map(); for (const v of list) m.set(v, (m.get(v) ?? 0) + 1); return [...m].map(([value, uses]) => ({ value, uses })); };
const size = (v) => (v.endsWith("rem") ? parseFloat(v) * 16 : parseFloat(v));
const px = (re, text) => tally([...text.matchAll(re)].flatMap((m) => m[1].match(/-?\d*\.?\d+(?:px|rem)/g) ?? []).map(size).filter((v) => v > 0));
const num = (re, text) => tally([...text.matchAll(re)].map((m) => parseFloat(m[1])).filter((v) => v > 0));
const often = (list, n = 14) => list.sort((a, b) => b.uses - a.uses).slice(0, n).sort((a, b) => a.value - b.value);
const most = (list, n) => list.sort((a, b) => b.uses - a.uses).slice(0, n);
export function writeFoundations() {
  const out = {};
  for (const app of APPS) {
    const files = (ok) => [...new Set(app.roots.flatMap((r) => walk(join(app.at, r), ok)))].map((f) => strip(readFileSync(f, "utf8"))).join("\n");
    const code = files((n) => /\.[tj]sx?$/.test(n) && !/\.(test|spec)\./.test(n)), css = `${files((n) => n.endsWith(".css"))}\n${app.css.map((c) => strip(readFileSync(join(app.at, c), "utf8"))).join("\n")}`;
    // Styles written in the code count too: style={{ padding: 12 }}, StyleSheet.create, css-in-js.
    const both = (cssRe, codeRe, n) => { const m = new Map(); for (const { value, uses } of [...px(cssRe, css), ...num(codeRe, code)]) m.set(value, (m.get(value) ?? 0) + uses); return often([...m].map(([value, uses]) => ({ value, uses })), n); };
    out[app.id] = {
      names: [...new Set([...css.matchAll(/(?::root|html|@theme)[^{]*\{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/(--[a-zA-Z][\w-]*)\s*:/g)].map((x) => x[1])))],
      spacing: both(/(?:padding|margin|gap)[\w-]*:\s*([^;}]+)/g, /(?:padding|margin|gap|rowGap|columnGap)(?:Horizontal|Vertical|Top|Bottom|Left|Right)?:\s*(\d+\.?\d*)\b/g),
      radius: both(/border-radius:\s*([^;}]+)/g, /borderRadius:\s*(\d+\.?\d*)\b/g, 12),
      type: both(/font(?:-size)?:\s*([^;}]+)/g, /fontSize:\s*(\d+\.?\d*)\b/g),
      shadows: most(tally([...css.matchAll(/box-shadow:\s*([^;}]+)/g), ...code.matchAll(/boxShadow:\s*["'`]([^"'`]+)["'`]/g)].map((m) => m[1].trim()).filter((v) => v !== "none" && !/^inset/.test(v))), 8),
      motion: often(tally([...css.matchAll(/(?:transition|animation)[\w-]*:\s*([^;}]+)/g)].flatMap((m) => m[1].match(/\b\d*\.?\d+m?s\b/g) ?? []).map((v) => (v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000)).concat([...code.matchAll(/\bduration:\s*(\d+\.?\d*)\b/g)].map((m) => (Number(m[1]) <= 10 ? Number(m[1]) * 1000 : Number(m[1])))).filter((v) => v >= 1 && v <= 1000)), 10),
      curves: most(tally([...`${css}\n${code}`.matchAll(/cubic-bezier\([\d.,\s-]*\)/g)].map((m) => m[0].replace(/\s+/g, " "))), 6),
    };
  }
  writeFileSync(join(LIB, "generated/foundations.json"), `${JSON.stringify(out, null, 1)}\n`);
}
