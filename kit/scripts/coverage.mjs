// Writes coverage.json: every exported component and where it stands. A story file's own `covers` and
// `parts` (lib/about.ts) say what it shows; stories/<section>/coverage-notes.json says what has nothing to show, and why.
// With --check it fails when a component has no standing, or one marked covered has no story.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import config from "../library.config.mjs";
import { APPS, LIB, parse, readComponents, walk } from "./components.mjs";

const SURFACES = [...Object.keys(config.surfaces), "captured"];
const all = readComponents();
const wrong = [];
const standing = {};
const word = (n) => (ts.isStringLiteralLike(n) ? n.text : null);
const prop = (o, name) => o.properties.find((p) => ts.isPropertyAssignment(p) && (p.name.text ?? p.name.getText()) === name)?.initializer;
const STANDINGS = ["covered", "part of", "not visual", "cannot render"];
const set = (id, value, from) => {
  if (!all[id]) return wrong.push(`${from}: no component called ${id}`);
  const was = standing[id];
  // Covered on its own beats being part of another.
  if (was && (was.status === "covered" || STANDINGS.indexOf(was.status) <= STANDINGS.indexOf(value.status))) { if (was.status === "covered" && value.status === "covered") was.stories = [...new Set([...was.stories, ...value.stories])]; return; }
  standing[id] = value;
};
const files = walk(join(LIB, "stories"), (n) => n.endsWith(".stories.tsx"));
const counts = { stories: 0, pages: 0 };
const pages = [];
for (const file of files) {
  const from = relative(LIB, file), s = parse(file);
  let title = null, abouts = [], stories = 0;
  const go = (n) => {
    if (ts.isPropertyAssignment(n) && n.name.getText() === "title" && !title && word(n.initializer)?.includes("/")) title = word(n.initializer);
    if (ts.isCallExpression(n) && n.expression.getText() === "about" && n.arguments[0] && ts.isObjectLiteralExpression(n.arguments[0])) abouts.push(n.arguments[0]);
    ts.forEachChild(n, go);
  };
  go(s);
  s.forEachChild((x) => { if (ts.isVariableStatement(x) && x.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) stories += x.declarationList.declarations.length; });
  counts.stories += stories; counts.pages++;
  if (!title) { wrong.push(`${from}: no title`); continue; }
  if (!abouts.length && !/^(Overview|Foundations|End-to-end flows)/.test(title)) wrong.push(`${from}: no about({...})`);
  if (!stories) wrong.push(`${from}: no story`);
  pages.push({ title, stories, surfaces: [...new Set(abouts.flatMap((a) => prop(a, "surfaces")?.elements?.map(word) ?? []))] });
  for (const x of abouts.flatMap((a) => prop(a, "surfaces")?.elements?.map(word) ?? [])) if (!SURFACES.includes(x)) wrong.push(`${from}: no surface called ${x}`);
  for (const a of abouts) {
    const surfaces = prop(a, "surfaces")?.elements?.map(word) ?? [];
    for (const c of prop(a, "covers")?.elements ?? []) if (word(c)) { set(word(c), { status: "covered", stories: [title], surfaces }, from); } else wrong.push(`${from}: covers has something other than plain words`);
    for (const p of prop(a, "parts")?.properties ?? []) if (ts.isPropertyAssignment(p)) set(word(p.name) ?? p.name.getText(), { status: "part of", parent: word(p.initializer), stories: [title] }, from);
  }
}
for (const file of walk(join(LIB, "stories"), (n) => n === "coverage-notes.json")) for (const [id, v] of Object.entries(JSON.parse(readFileSync(file, "utf8")))) {
  const from = relative(LIB, file);
  if (!["not visual", "cannot render", "part of"].includes(v.status)) wrong.push(`${from}: ${id} is "${v.status}"`);
  else if (v.status !== "part of" && !v.reason) wrong.push(`${from}: ${id} has no reason`);
  else set(id, v, from);
}
for (const [id, v] of Object.entries(standing)) if (v.status === "part of" && !(standing[v.parent]?.status === "covered" || standing[v.parent]?.status === "part of")) wrong.push(`${id}: part of ${v.parent}, which has no story`);
// A context draws nothing: it needs no one to say so.
for (const [id, c] of Object.entries(all)) if (c.context && !standing[id]) standing[id] = { status: "not visual", reason: "A context: it holds values and draws nothing." };
const missing = Object.keys(all).filter((id) => !standing[id]);
missing.forEach((id) => wrong.push(`nothing says where ${id} stands`));
const components = Object.fromEntries(Object.entries(all).map(([id, c]) => [id, { name: c.name, file: c.file, app: APPS.find((a) => a.id === c.app).says, ...(standing[id] ?? { status: "missing" }) }]));
const tally = (app) => { const list = Object.values(components).filter((c) => c.app === app); return { all: list.length, ...Object.fromEntries([...STANDINGS, "missing"].map((s) => [s, list.filter((c) => c.status === s).length])) }; };
const bySurface = Object.fromEntries(SURFACES.map((s) => [s, pages.filter((p) => p.surfaces.includes(s)).reduce((n, p) => ({ pages: n.pages + 1, stories: n.stories + p.stories }), { pages: 0, stories: 0 })]));
const summary = { surfaces: bySurface, apps: Object.fromEntries(APPS.map((a) => [a.says, tally(a.says)])), pages: counts.pages, stories: counts.stories };
if (!process.argv.includes("--check") || !missing.length || !existsSync(join(LIB, "coverage.json"))) writeFileSync(join(LIB, "coverage.json"), `${JSON.stringify({ summary, pages: pages.sort((a, b) => a.title.localeCompare(b.title)), components }, null, 1)}\n`);
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const said = only ? wrong.filter((w) => only.split(",").some((o) => w.includes(o))) : wrong;
if (process.argv.includes("--check") || only) { said.slice(0, 200).forEach((w) => console.error(w)); console.log(JSON.stringify(summary)); process.exit(said.length ? 1 : 0); }
console.log(JSON.stringify(summary), `${wrong.length} to settle`);
