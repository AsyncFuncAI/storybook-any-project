// node scripts/build.mjs [out] [--stories "cards/**/*.stories.tsx;more/**/*.stories.tsx"]
// Storybook in one folder any file server can serve from any path. With --stories, a quick build of those only. With --draft,
// a whole one while some components still have no standing: the last build never has it.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import config from "../library.config.mjs";
import { APPS, LIB } from "./components.mjs";
const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; };
const stories = flag("--stories");
const draft = args.includes("--draft") && !!args.splice(args.indexOf("--draft"), 1);
const out = resolve(LIB, args[0] ?? "dist/site");
// The folder is emptied first, so it is only ever one inside dist/.
if (!out.startsWith(resolve(LIB, "dist") + "/")) { console.error("Build into a folder inside dist/, such as dist/site"); process.exit(1); }
const run = (cmd, a, env = {}) => {
  try { return execFileSync(cmd, a, { cwd: LIB, env: { ...process.env, ...env, STORYBOOK_DISABLE_TELEMETRY: "1", CI: "1" }, encoding: "utf8", stdio: "pipe", maxBuffer: 1e9 }); }
  catch (e) { console.error(`${e.stdout}\n${e.stderr}`.split("\n").filter((l) => !/tsconfig/.test(l)).slice(-60).join("\n")); process.exit(1); }
};
if (!stories) { run("node", ["scripts/extract.mjs"]); run("node", ["scripts/coverage.mjs", ...(draft ? [] : ["--check"])]); }
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
run("npx", ["storybook", "build", "-o", out, "--quiet"], stories ? { STORIES: stories } : {});

// Storybook's notes for other tools.
rmSync(join(out, "manifests"), { recursive: true, force: true });
writeFileSync(join(out, "favicon.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${config.accent}"/></svg>`);
writeFileSync(join(out, "robots.txt"), "User-agent: *\nDisallow: /\n");
// What a public page has no use for, and the dev server's address in the page's policy.
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]));
for (const f of files(out)) {
  if (f.endsWith(".map") || f.endsWith("project.json") || f.endsWith(".DS_Store")) { rmSync(f); continue; }
  if (extname(f) === ".html") writeFileSync(f, readFileSync(f, "utf8").replaceAll(" ws://localhost:*", "").replace(/<title>storybook[^<]*<\/title>/i, `<title>${config.name} component library</title>`).replace(/<title>@storybook[^<]*<\/title>/i, `<title>${config.name} component library</title>`));
  if (/\.(js|css)$/.test(f)) { const t = readFileSync(f, "utf8"), n = t.replace(/\n?\/[/*]# sourceMappingURL=[^\n]*/g, "").replaceAll(LIB, "/library").replaceAll(new RegExp(APPS.map((a) => a.at.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|"), "g"), "/app"); if (n !== t) writeFileSync(f, n); }
}
// The shell asks for these per page. Its props come from generated/components.json instead, so they carry names only:
// no code of the stories, and no words from the apps' own comments.
for (const kind of ["docgen", "story-docs"]) { const at = join(out, "services/core", kind); if (existsSync(at)) for (const f of files(at)) { const { components } = JSON.parse(readFileSync(f, "utf8")); writeFileSync(f, JSON.stringify({ components: Object.fromEntries(Object.entries(components).map(([id, c]) => [id, { id, name: c.name, path: c.path, jsDocTags: {}, ...(kind === "docgen" ? { argTypes: {} } : { stories: {} }) }])) })); } }
// Hundreds of tiny files say only names, so they go in one, and a small script hands them out when the shell asks.
const names = {};
for (const kind of ["docgen", "story-docs"]) { const at = join(out, "services/core", kind); if (existsSync(at)) { for (const f of files(at)) names[`core/${kind}/${basename(f)}`] = JSON.parse(readFileSync(f, "utf8")); rmSync(at, { recursive: true }); } }
if (Object.keys(names).length) {
  writeFileSync(join(out, "names.json"), JSON.stringify(names));
  writeFileSync(join(out, "names.js"), `(() => { const real = window.fetch.bind(window); let all;
  window.fetch = (what, how) => { const key = typeof what === "string" && /^\\.\\/services\\/(core\\/(?:docgen|story-docs)\\/.+\\.json)$/.exec(what)?.[1]; if (!key) return real(what, how);
    all ??= real("./names.json").then((r) => { if (!r.ok) throw new Error("names.json: " + r.status); return r.json(); }).catch((e) => { all = undefined; throw e; });
    return all.then((a) => (a[key] ? new Response(JSON.stringify(a[key]), { headers: { "content-type": "application/json" } }) : new Response("not found", { status: 404 }))); };
})();\n`);
  for (const page of ["index.html", "iframe.html"]) { const f = join(out, page), html = readFileSync(f, "utf8"); writeFileSync(f, html.replace(/<head>/i, (m) => `${m}\n<script src="./names.js"></script>`)); }
}
// A style sheet leaves an empty script behind it. The same words under fifty names become one file.
const twins = new Map(), same = new Map();
for (const f of files(join(out, "assets")).sort()) if (f.endsWith(".js") && statSync(f).size < 200) { const t = readFileSync(f, "utf8"); if (twins.has(t)) { same.set(basename(f), basename(twins.get(t))); rmSync(f); } else twins.set(t, f); }
if (same.size) for (const f of files(out)) if (/\.(js|html)$/.test(f)) { const t = readFileSync(f, "utf8"), n = t.replace(/[\w.-]+\.js\b/g, (name) => same.get(name) ?? name); if (n !== t) writeFileSync(f, n); }
// Quick to browse: smaller pictures, early hints, and a worker that keeps the files.
if (!stories) console.log(run("node", ["scripts/speed.mjs", out]).trim());
const count = files(out).length;
if (count > (config.files ?? 500)) { console.error(`${count} files: the host takes at most ${config.files ?? 500} (.storybook/pack.ts)`); process.exitCode = 1; }
const size = files(out).reduce((n, f) => n + statSync(f).size, 0);
console.log(`${out}: ${files(out).length} files, ${(size / 1e6).toFixed(1)} MB`);
