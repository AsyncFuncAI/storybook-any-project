// Looks through the built folder for what a public page must not carry. node scripts/audit.mjs [site]
import { readdirSync, readFileSync, statSync } from "node:fs";
import { execSync } from "node:child_process";
import { userInfo } from "node:os";
import { extname, join, relative, resolve } from "node:path";
import config from "../library.config.mjs";
import { LIB } from "./components.mjs";
const site = resolve(LIB, process.argv[2] ?? "dist/site");
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const files = walk(site);
// Each of these must be nowhere. Who built it, from this machine, and config.never, from you.
const said = (cmd) => { try { return execSync(cmd, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return ""; } };
const whole = (words) => new RegExp(`(?<![\\w-])(?:${words.filter((w) => w.length > 3).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") || "(?!)"})(?![\\w-])`, "g");
const NEVER = {
  "a path of this computer": /\/(?:Users|home)\/(?!you\b|user\b|person\b|sam\b)[a-z][\w.-]*/g,
  "a key": /\b(sk-[A-Za-z0-9_-]{20,}|sk_live_\w+|ghp_\w{20,}|gho_\w{20,}|github_pat_\w+|xox[abps]-[\w-]{10,}|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|npm_\w{30,}|eyJhbGciOi[\w-]+\.[\w-]+\.[\w-]+|-----BEGIN [A-Z ]*PRIVATE KEY)/g,
  "an internal host": /[\w-]+(?:\.[\w-]+)*\.(railway\.app|railway\.internal|up\.railway|ngrok\.\w+|vercel\.app|fly\.dev|supabase\.co|herokuapp\.com|amazonaws\.com|run\.app)\b|https?:\/\/[\w.-]+\.internal\b/g,
  "whoever built it": whole([userInfo().username, said("git config user.name"), said("git config user.email")]),
  "a source map": /[#@] ?sourceMappingURL=(?!data:)/g,
  "a dev server": /ws:\/\/localhost/g,
  ...Object.fromEntries(config.never.map((re, i) => [`never[${i}] of library.config.mjs`, new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`)])),
};
// Read by a person: listed with how often, to look at.
const LOOK = {
  "email addresses": /[\w.+-]+@(?!\d+\.\d)[\w-]+(?:\.[\w-]+)+/g,   // not a package's version, hasown@2.0.2
  "web hosts": /https?:\/\/([\w.-]+)/g,
};
let bad = 0; const seen = Object.fromEntries(Object.keys(LOOK).map((k) => [k, new Map()]));
for (const f of files) {
  if (extname(f) === ".map") { bad++; console.log(`source map file: ${relative(site, f)}`); }
  const text = readFileSync(f, [".js", ".css", ".html", ".json", ".svg", ".txt", ".mjs"].includes(extname(f)) ? "utf8" : "latin1");
  const read = [".js", ".css", ".html", ".json", ".svg", ".txt", ".mjs"].includes(extname(f));
  for (const [what, re] of Object.entries(NEVER)) { if (!read && !/computer|built|never/.test(what)) continue; const hits = [...new Set(text.match(re) ?? [])]; if (hits.length) { bad++; console.log(`FOUND ${what} in ${relative(site, f)}: ${/key/.test(what) ? `${hits.length}, not printed` : hits.slice(0, 5).join(", ")}`); } }
  if (read) for (const [what, re] of Object.entries(LOOK)) for (const m of text.matchAll(re)) { const v = m[1] ?? m[0]; seen[what].set(v, (seen[what].get(v) ?? 0) + 1); }
}
for (const [what, m] of Object.entries(seen)) console.log(`${what}: ${[...m].sort((a, b) => b[1] - a[1]).map(([v, n]) => `${v} (${n})`).join(", ")}`);
const noindex = files.filter((f) => extname(f) === ".html").filter((f) => !/<meta name="robots" content="noindex/.test(readFileSync(f, "utf8")));
noindex.forEach((f) => { bad++; console.log(`no noindex: ${relative(site, f)}`); });
console.log(`${files.length} files, ${(files.reduce((n, f) => n + statSync(f).size, 0) / 1e6).toFixed(1)} MB, ${bad} problems`);
process.exit(bad ? 1 : 0);
