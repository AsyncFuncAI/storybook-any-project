#!/usr/bin/env node
// Starts a component library beside a project: copies the kit, reads the project, writes a first library.config.mjs, the
// setup of each app and package.json. It installs nothing and changes nothing of the project's.
// node start.mjs <project folder> [--out storybook] [--name "Product"] [--apps apps/web,apps/phone]
// [--only components/ui,components/billing] (part of an app: these folders, from the app's own) [--dry]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const KIT = resolve(dirname(fileURLToPath(import.meta.url)), "../kit");
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const dry = args.includes("--dry") && !!args.splice(args.indexOf("--dry"), 1);
const outName = flag("--out", "storybook"), named = flag("--name", null), only = flag("--apps", null), part = flag("--only", null)?.split(",").map((f) => f.replace(/^\.\/|\/+$/g, "")) ?? null;
if (!args[0]) { console.error("node start.mjs <project folder> [--out storybook] [--name Product] [--apps a,b] [--only folder,folder] [--dry]"); process.exit(1); }
const project = resolve(args[0]), out = resolve(project, outName);
const json = (f) => { try { return JSON.parse(readFileSync(f, "utf8").replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1")); } catch { return null; } };
const isDir = (d) => existsSync(d) && statSync(d).isDirectory();
const SKIP = /^(node_modules|\..*|dist|build|out|coverage|ios|android|vendor|target)$/;
const walk = (d, deep = 9) => (deep && isDir(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (SKIP.test(e.name) || join(d, e.name) === out || isDir(join(d, e.name, ".storybook")) ? [] : walk(join(d, e.name), deep - 1)) : [join(d, e.name)])) : []);
const depsOf = (p) => ({ ...p?.peerDependencies, ...p?.devDependencies, ...p?.dependencies });

// The apps: every package that has React and components of its own.
const places = only ? only.split(",") : [".", ...["apps", "packages", "clients", "web", "frontend", "client", "ui", "dashboard", "mobile", "app"].flatMap((d) => (isDir(join(project, d)) ? [d, ...readdirSync(join(project, d)).map((s) => join(d, s))] : []))];
const apps = [];
for (const place of places) {
  const at = resolve(project, place), pkg = json(join(at, "package.json"));
  if (!pkg || !depsOf(pkg).react) continue;
  const files = walk(at).filter((f) => !apps.some((a) => a.at !== at && a.place !== "." && f.startsWith(`${a.at}/`)));
  const ours = part?.filter((r) => isDir(join(at, r)));
  if (part && !ours.length) continue;
  const drawn = files.filter((f) => !part || ours.some((r) => relative(at, f).startsWith(`${r}/`))).filter((f) => /\.[tj]sx$/.test(f) && !/\.(test|spec|stories)\.|__tests__|\/tests?\/|\/e2e\//.test(f));
  if (!drawn.length) continue;
  const deps = depsOf(pkg), native = !!deps["react-native"], next = !!deps.next;
  // Top folders that hold components; src alone when everything is under it.
  const roots = ours ?? [...new Set(drawn.map((f) => relative(at, f).split("/")).map((p) => (p.length > 1 ? p[0] : ".")))].filter((r) => r !== ".");
  if (!roots.length) roots.push(".");
  const ts = json(join(at, "tsconfig.json")) ?? {}, app = json(join(at, "tsconfig.app.json")) ?? {}, co = { ...ts.compilerOptions, ...app.compilerOptions };
  const aliases = Object.fromEntries(Object.entries(co.paths ?? {}).filter(([k, v]) => k.endsWith("/*") && v[0]?.endsWith("*")).map(([k, v]) => [k.slice(0, -1), join(co.baseUrl ?? ".", v[0].slice(0, -1)).replace(/^\.\/?/, "")]).map(([k, v]) => [k, v && !v.endsWith("/") ? `${v}/` : v]));
  // Style sheets its entry files import, in order.
  const entries = files.filter((f) => /(^|\/)(layout|_app|main|index|App|root|_layout)\.[tj]sx?$/.test(relative(at, f)) && relative(at, f).split("/").length <= 4).sort((a, b) => a.split("/").length - b.split("/").length);
  const css = [];
  for (const f of entries) for (const [, path] of readFileSync(f, "utf8").matchAll(/^\s*import\s+["']([^"']+\.css)["']/gm)) {
    const alias = Object.entries(aliases).find(([a]) => path.startsWith(a)), hit = alias ? join(at, alias[1], path.slice(alias[0].length)) : path.startsWith(".") ? resolve(dirname(f), path) : null;
    if (hit && existsSync(hit) && !css.includes(relative(at, hit))) css.push(relative(at, hit));
  }
  // And those a layout links to by address, from its public folder. In the head they come before the imported ones, in the
  // body after, and the later one wins where two rules tie.
  const last = [];
  for (const f of [...entries, join(at, "index.html")].filter(existsSync)) {
    const text = readFileSync(f, "utf8"), body = text.search(/<body\b/), first = [];
    for (const m of text.matchAll(/href=["'{`]+(\/[^"'`?]+\.css)/g)) { const hit = join("public", m[1]); if (existsSync(join(at, hit)) && ![...css, ...first, ...last].includes(hit)) (body >= 0 && m.index > body ? last : first).push(hit); }
    css.unshift(...first);
  }
  css.push(...last);
  const sheets = files.filter((f) => f.endsWith(".css")).map((f) => readFileSync(f, "utf8")).join("\n");
  const dark = native ? (drawn.some((f) => /useColorScheme|Appearance\.(get|add)/.test(readFileSync(f, "utf8"))) || files.some((f) => /\.ts$/.test(f) && /useColorScheme|Appearance\.(get|add)/.test(readFileSync(f, "utf8"))) ? "media" : "none") : /\.dark\b/.test(sheets) || /darkMode:\s*["'[]*class/.test(files.filter((f) => /tailwind\.config/.test(f)).map((f) => readFileSync(f, "utf8")).join()) ? "class" : /\[data-theme[~^*]?=["']?[\w-]*dark/.test(sheets) ? "data-theme" : /prefers-color-scheme:\s*dark/.test(sheets) ? "media" : "none";
  const id = (place === "." ? (native ? "phone" : "web") : basename(place)).replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const holds = isDir(join(at, "public")) ? readdirSync(join(at, "public")).filter((f) => !f.startsWith(".")).slice(0, 20) : [];
  apps.push({ code: files.filter((f) => /\.[tj]sx?$/.test(f) && !/\.(test|spec|stories|config|d)\.|__tests__|\/tests?\/|\/e2e\/|\/scripts\//.test(f)), holds, at, place, id, says: native ? "Phone app" : place === "." ? "Web app" : id.replace(/^./, (c) => c.toUpperCase()), roots, kind: native ? "native" : "web", css, aliases, dark, next, deps: pkg.dependencies ?? {}, all: deps, drawn: drawn.length, tailwind: deps.tailwindcss ?? deps["@tailwindcss/postcss"] ?? deps["@tailwindcss/vite"] ?? null, pkg, folder: new Set(files.map((f) => dirname(relative(at, f)).split("/").slice(0, 3).join("/"))) });
}
if (!apps.length && part) { console.error(`No components in ${part.join(", ")}. Name folders from the app's own folder.`); process.exit(1); }
if (!apps.length) { console.error("No React app with .tsx or .jsx files found here. Name its folder with --apps. For Vue or Svelte see references/foundation.md."); process.exit(1); }
const name = named ?? (json(join(project, "package.json"))?.name ?? basename(project)).replace(/^@[^/]+\//, "").replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());
// A first guess at the sidebar, from the names of the folders the components are in. The lead renames these to match the product.
const groups = [...new Set(apps.flatMap((a) => [...a.folder].filter((f) => !(a.kind === "native" && f.startsWith("modules/")) && /(^|\/)(components|features|modules|screens|views|ui)\//.test(`${f}/`)).map((f) => f.split(/(?:components|features|modules|screens|views)\/?/).at(-1)?.split("/")[0]).filter((g) => g && !/^(ui|common|shared|src|app|lib|__.*|\[.*|\(.*)$/.test(g))))].slice(0, 14).map((g) => g.replace(/[-_]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/^./, (c) => c.toUpperCase()));
for (const a of apps) console.log(`${a.id}: ${a.place}, ${a.kind}${a.next ? ", Next.js" : ""}${a.tailwind ? `, Tailwind ${a.tailwind}` : ""}, ${a.drawn} files with components in ${a.roots.join(", ")}; styles ${a.css.join(", ") || "none found"}; dark by ${a.dark}${a.holds.length ? "; has a public folder, not served until you say which parts" : ""}; aliases ${JSON.stringify(a.aliases)}`);
if (dry) process.exit(0);
if (existsSync(out)) { console.error(`${out} is already there. Nothing was written.`); process.exit(1); }

cpSync(KIT, out, { recursive: true });
renameSync(join(out, "gitignore"), join(out, ".gitignore"));
const q = JSON.stringify, dirOf = (a) => relative(out, a.at) || ".";
writeFileSync(join(out, "library.config.mjs"), `${readFileSync(join(KIT, "library.config.mjs"), "utf8").split("\n")[0]}
export default {
  name: ${q(name)},
  scope: ${q(part ? "Part of the app" : "")},   // shown on the first page. Only part of the app here: say which, as a person would
  accent: "#1d5fa8", accentDark: "#8cc4ff",   // the product's own colour, light and dark
  apps: [
${apps.map((a) => `    {
      id: ${q(a.id)}, says: ${q(a.says)}, dir: ${q(dirOf(a))}, roots: ${q(a.roots)}, kind: ${q(a.kind)},
      css: ${q(a.css)}, aliases: ${q(a.aliases)},
      // Folders it serves pictures and fonts from, copied whole and published, so look inside first: "public", or part of it as
      // { from: "public/assets", to: "assets" }.${a.holds.length ? ` Its public folder holds: ${a.holds.join(", ")}` : ""}
      public: [],
      stand: {},                              // stand-ins, by package or by path: { "src/lib/api.ts": "mocks/api.ts" }
      dark: ${q(a.dark)},                          // "class" (html.dark), "data-theme", "media" or "none"${a.kind === "native" ? '\n      theme: "",                              // the name its code reads colours from ("colors" for colors.text)' : ""}
    },`).join("\n")}
  ],
  // What a reader can be looking at. Titles use the name: "<Section>/<surface name>/<Component>". width: how wide it is there.
  surfaces: {
${apps.map((a) => `    ${q(a.id)}: { app: ${q(a.id)}, name: ${q(a.says)}, says: ${q(a.says)} },${a.kind === "web" ? `\n    ${q(`${a.id}-phone`)}: { app: ${q(a.id)}, name: ${q(`${a.says} on a phone`)}, says: ${q(`${a.says} in a phone's browser`)}, width: 390 },` : ""}`).join("\n")}
  },
  // The sidebar's order, and one line on each for the first page. A first guess from the folders: rename to what a person sees.
  sections: {
    Primitives: "Buttons, fields and the small parts everything else is made of.",
${groups.filter((g) => g !== "Primitives").map((g) => `    ${q(g)}: "",`).join("\n")}
    "System states": "Loading, empty, offline and failed.",
  },
  // Real names, addresses and hosts in the app's own sample data: swapped as the source is read, never on disk.
  swap: [],
  never: [],                                  // [/real customer/i]: the build must not contain these
  files: 500,                                 // the most files the host takes (a sharenow Site: 500)
};
`);
mkdirSync(join(out, "setup"), { recursive: true });
for (const a of apps) {
  const up = relative(join(out, "setup"), a.at) || ".", web = a.kind === "web";
  writeFileSync(join(out, "setup", `${a.id}.tsx`), web ? `// ${a.says}: its styles, what its components expect to be there, and the stage they stand on.
${a.css.map((c) => `import "${up}/${c}";`).join("\n")}
import type { Setup, StageProps } from "../lib/setup";
import { setDark, WebStage } from "../lib/stage";

function Stage(p: StageProps) {
  setDark(${q(a.dark)}, p.theme);
  // The app's providers go round the children, with sample data: <QueryClientProvider client={sample}>...
  return <WebStage {...p} />;
}
export default { Stage } satisfies Setup;
` : `// ${a.says}: its sample data, and the phone it is drawn in. React Native for Web draws it; what iOS or Android draws is a stand-in.
import type { Setup, StageProps } from "../lib/setup";
import { PHONE, PhoneFrame } from "../lib/stage";
import { setPhoneSize, setScheme } from "../mocks/native/frame";
import "../lib/phone.css";

function Stage({ children, look, theme }: StageProps) {
  setScheme(theme);
  setPhoneSize(PHONE);
  // The app's providers go round the children, with sample data.
  return <PhoneFrame look={look} theme={theme}>{children}</PhoneFrame>;
}
export default { Stage } satisfies Setup;
`);
  const template = readFileSync(join(KIT, "stories/foundations/tokens.template.tsx"), "utf8");
  writeFileSync(join(out, `stories/foundations/${a.id}${web ? "" : ".native"}.stories.tsx`), template.replaceAll("__APP__", a.id).replaceAll("__SAYS__", a.says).replaceAll("__SURFACE__", a.id));
}
rmSync(join(out, "stories/foundations/tokens.template.tsx"));
if (!apps.some((a) => a.kind === "native")) { rmSync(join(out, "mocks/native"), { recursive: true }); rmSync(join(out, "lib/phone.css")); }
if (!apps.some((a) => a.next)) rmSync(join(out, "mocks/next"), { recursive: true });

// Packages: what the apps ask for, less what only a server or a phone can run.
const NOT = /^(next|sharp|express|fastify|hono|pg|mysql2?|postgres|sqlite3|better-sqlite3|prisma|@prisma\/.*|drizzle-kit|mongoose|redis|ioredis|aws-sdk|@aws-sdk\/.*|firebase-admin|dotenv|puppeteer|playwright|expo|expo-.*|@expo\/.*|react-native|@react-native\/.*|react-native-webrtc|@sentry\/.*|tailwindcss|@tailwindcss\/.*|autoprefixer|postcss|eslint.*|vite|typescript)$/;
const local = (v) => /^(workspace:|file:|link:|portal:|\*$)/.test(v);
const pkg = json(join(KIT, "package.json")), left = [];
pkg.name = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-component-library`;
for (const a of apps) for (const [d, v] of Object.entries(a.deps)) if (!NOT.test(d)) { if (local(v)) left.push(`${d} (${v})`); else pkg.dependencies[d] ??= v; }
// What the code imports and its own package.json doesn't name (another package brings it), at the version the lock file has.
const strangers = [], plain = [];
const answered = readFileSync(join(KIT, ".storybook/source.ts"), "utf8").match(/const NATIVE[\s\S]*?\n\};/)[0];
const node = /^(node:|bun(:|$)|(assert|buffer|child_process|crypto|events|fs|http|https|module|net|os|path|perf_hooks|process|readline|stream|tls|url|util|vm|worker_threads|zlib)(\/|$))/;
for (const a of apps) {
  const used = new Set(a.code.flatMap((f) => [...readFileSync(f, "utf8").matchAll(/^\s*(?:(?:import|export)\b[^"';]*?\bfrom\s*|import\s*)["']([^"'.\/][^"']*)["']/gm)].map((m) => m[1])).filter((i) => !node.test(i) && !Object.keys(a.aliases).some((p) => i.startsWith(p)) && !/^[~#]/.test(i)).map((i) => i.split("/").slice(0, i[0] === "@" ? 2 : 1).join("/")));
  const lock = [a.at, project].map((d) => json(join(d, "package-lock.json"))?.packages).find(Boolean) ?? {};
  for (const d of used) {
    if (a.kind === "native" && /^(expo|@expo|@react-native|react-native-|@[^/]+\/(expo|react-native)-)/.test(d) && NOT.test(d) && !answered.includes(`"${d}"`) && !answered.includes(` ${d}:`) && !(d.startsWith("expo-") && answered.includes(`"${d.slice(5)}"`))) plain.push(d);
    if (NOT.test(d) || /^(react|react-dom|react-native|server-only|client-only)$/.test(d) || a.all[d] || pkg.dependencies[d]) continue;
    const v = lock[`node_modules/${d}`]?.version ?? json(join(a.at, "node_modules", d, "package.json"))?.version ?? json(join(project, "node_modules", d, "package.json"))?.version;
    if (v) pkg.dependencies[d] = v; else strangers.push(`${d} (${a.id})`);
  }
}
const web = apps.find((a) => a.kind === "web") ?? apps[0];
pkg.dependencies.react = web.all.react; pkg.dependencies["react-dom"] = web.all["react-dom"] ?? web.all.react;
if (/^\D*18/.test(web.all.react)) { pkg.devDependencies["@types/react"] = "^18"; pkg.devDependencies["@types/react-dom"] = "^18"; }
if (apps.some((a) => a.kind === "native")) {
  Object.assign(pkg.dependencies, { "react-native-web": pkg.dependencies["react-native-web"] ?? "^0.21.2" });
  pkg.devDependencies["@babel/core"] = "^7.28.0"; pkg.devDependencies["@babel/plugin-syntax-jsx"] = "^7.27.0"; pkg.devDependencies["@babel/plugin-syntax-typescript"] = "^7.27.0";
}
const tw = apps.find((a) => a.tailwind && a.kind === "web");
if (tw) {
  const four = /^\D*4/.test(tw.tailwind), conf = ["ts", "js", "mjs", "cjs"].map((e) => `tailwind.config.${e}`).find((f) => existsSync(join(tw.at, f)));
  pkg.devDependencies.tailwindcss = tw.all.tailwindcss ?? tw.tailwind;
  if (four) pkg.devDependencies["@tailwindcss/postcss"] = tw.all["@tailwindcss/postcss"] ?? tw.tailwind; else pkg.devDependencies.autoprefixer = "^10";
  pkg.devDependencies.postcss = "^8";
  writeFileSync(join(out, "postcss.config.mjs"), four
    ? `// Tailwind reads the app's own files for the classes it uses.\nexport default { plugins: { "@tailwindcss/postcss": { base: new URL(${q(`${dirOf(tw)}/`)}, import.meta.url).pathname } } };\n`
    : `import { isAbsolute, resolve } from "node:path";
import tailwindcss from "tailwindcss";
import loadConfig from "tailwindcss/loadConfig.js";
// The app's own config${conf ? "" : " (none was found: point this at it)"}. Its files are named from the app's folder, not from here.
const app = new URL(${q(`${dirOf(tw)}/`)}, import.meta.url).pathname, config = loadConfig(resolve(app, ${q(conf ?? "tailwind.config.js")}));
const here = (f) => (typeof f !== "string" ? f : f[0] === "!" ? \`!\${here(f.slice(1))}\` : isAbsolute(f) ? f : resolve(app, f));
const content = Array.isArray(config.content) ? config.content : config.content.files;
export default { plugins: [tailwindcss({ ...config, content: content.map(here) })] };\n`);
}
writeFileSync(join(out, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);
console.log(`\nWritten to ${out}. Next:\n  cd ${out} && npm install --legacy-peer-deps && npm run extract${left.length ? `\nPackages of the project's own, to answer with an alias or a stand-in: ${left.join(", ")}` : ""}${strangers.length ? `\nImported, but named in no package.json or lock file here: ${strangers.join(", ")}` : ""}${plain.length ? `\nPhone packages with no stand-in yet (mocks/native, then stand in library.config.mjs): ${[...new Set(plain)].join(", ")}` : ""}`);
