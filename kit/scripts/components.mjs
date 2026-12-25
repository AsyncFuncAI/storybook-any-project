// Reads the apps' source: every exported component, its props as written in its types, and the tokens it uses.
import ts from "typescript";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import config from "../library.config.mjs";

export const LIB = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const APPS = config.apps.map((a) => ({ aliases: {}, css: [], roots: ["src"], ...a, at: resolve(LIB, a.dir) }));
export const walk = (d, ok) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (/^(node_modules|\.[\w-]+|dist|build|out|coverage|__tests__)$/.test(e.name) || join(d, e.name) === LIB || existsSync(join(d, e.name, ".storybook")) ? [] : walk(join(d, e.name), ok)) : ok(e.name) ? [join(d, e.name)] : [])).sort();
const parsed = new Map();
export const parse = (file) => {
  if (!parsed.has(file)) parsed.set(file, ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  return parsed.get(file);
};
const oneLine = (s) => s.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim();

/// A component: something exported with a capitalised name (or the file's default) that draws, takes props, or is made by a
/// wrapper (memo, forwardRef). `export { A }`, `export default A` and class components count.
const EXT = /\.[tj]sx$/;
const draws = (n) => { let yes = false; const go = (x) => { if (yes) return; if (ts.isJsxElement(x) || ts.isJsxSelfClosingElement(x) || ts.isJsxFragment(x)) yes = true; else ts.forEachChild(x, go); }; go(n); return yes; };
/// A default export with no name of its own is called by its file, or its folder: settings/page.tsx is SettingsPage.
function fileName(file) {
  const big = (s) => s.replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ?? "").toUpperCase()).replace(/^./, (c) => c.toUpperCase());
  const own = basename(file).replace(/\.[^.]+$/, "");
  return /^(index|page|layout|template|loading|error|not-found|_layout)$/.test(own) ? `${big(basename(dirname(file)))}${own === "index" ? "" : big(own)}` : big(own);
}
function componentsOf(file) {
  const s = parse(file), found = new Map(), out = new Map();
  const kind = (k) => (x) => x.modifiers?.some((m) => m.kind === k);
  const isOut = kind(ts.SyntaxKind.ExportKeyword), isDefault = kind(ts.SyntaxKind.DefaultKeyword), isAsync = kind(ts.SyntaxKind.AsyncKeyword);
  const line = (n) => s.getLineAndCharacterOfPosition(n.getStart()).line + 1;
  /// What a value makes: { fn, props } or null.
  const made = (init, typed) => {
    while (init && (ts.isAsExpression(init) || ts.isParenthesizedExpression(init) || ts.isSatisfiesExpression?.(init))) init = init.expression;
    if (!init) return null;
    const fc = typed && ts.isTypeReferenceNode(typed) && /(^|\.)(FC|FunctionComponent|VFC|ComponentType)$/.test(typed.typeName.getText()) ? typed.typeArguments?.[0] : null;
    if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) return draws(init) || fc || init.parameters[0]?.type ? { fn: init, props: fc, sure: draws(init) || !!fc } : null;
    if (ts.isIdentifier(init)) return found.get(init.text) ?? null;
    if (!ts.isCallExpression(init)) return null;
    const by = init.expression.getText();
    if (/createContext/.test(by)) return { fn: null, context: true, sure: true };
    if (!/memo|forwardRef|createAnimatedComponent|styled|observer|dynamic|lazy/.test(by) && !draws(init)) return null;
    const arg = init.arguments[0], inner = arg && made(arg);
    const types = init.typeArguments;
    return { fn: inner?.fn ?? null, props: inner?.props ?? (/forwardRef/.test(by) ? types?.[1] : /memo/.test(by) ? types?.[0] : null), sure: true };
  };
  s.forEachChild((x) => {
    if (ts.isFunctionDeclaration(x) && x.body) { const c = { fn: x, node: x, sure: draws(x), async: isAsync(x) }; if (x.name) found.set(x.name.text, c); if (isOut(x)) { const name = x.name?.text ?? fileName(file); if (/^[A-Z]/.test(name) ? c.sure || !isAsync(x) : isDefault(x) && c.sure) out.set(/^[A-Z]/.test(name) ? name : fileName(file), c); } }
    if (ts.isClassDeclaration(x) && x.heritageClauses?.some((h) => /Component\b/.test(h.getText()))) { const c = { fn: null, cls: x, node: x, props: x.heritageClauses[0].types[0].typeArguments?.[0], sure: true }; const name = x.name?.text ?? fileName(file); found.set(name, c); if (isOut(x)) out.set(name, c); }
    if (ts.isVariableStatement(x)) for (const d of x.declarationList.declarations) {
      if (!ts.isIdentifier(d.name)) continue;
      const c = made(d.initializer, d.type);
      if (!c) continue;
      const one = { ...c, node: d };
      found.set(d.name.text, one);
      if (isOut(x) && /^[A-Z]/.test(d.name.text) && !/^[A-Z0-9_]{2,}$/.test(d.name.text)) out.set(d.name.text, one);
    }
  });
  s.forEachChild((x) => {
    if (ts.isExportDeclaration(x) && !x.moduleSpecifier && !x.isTypeOnly && x.exportClause && ts.isNamedExports(x.exportClause)) for (const e of x.exportClause.elements) {
      const c = found.get((e.propertyName ?? e.name).text), name = e.name.text === "default" ? (e.propertyName?.text ?? fileName(file)) : e.name.text;
      if (c?.sure && /^[A-Z]/.test(name) && ![...out.values()].includes(c)) out.set(name, c);
    }
    if (ts.isExportAssignment(x)) { const c = made(x.expression), name = ts.isIdentifier(x.expression) ? x.expression.text : fileName(file); if (c?.sure && ![...out.values()].includes(c)) out.set(/^[A-Z]/.test(name) ? name : fileName(file), { node: x, ...c }); }
  });
  return [...out].map(([name, c]) => ({ name, ...c, line: line(c.node) }));
}

/// A named type in this file, or in the file it is imported from.
function findType(file, name, seen = new Set()) {
  if (seen.has(file + name)) return null;
  seen.add(file + name);
  const s = parse(file);
  let hit = null, from = null;
  s.forEachChild((x) => {
    if ((ts.isTypeAliasDeclaration(x) || ts.isInterfaceDeclaration(x)) && x.name.text === name) hit = x;
    if (ts.isImportDeclaration(x) && x.importClause?.namedBindings && ts.isNamedImports(x.importClause.namedBindings))
      for (const e of x.importClause.namedBindings.elements) if (e.name.text === name) from = { path: x.moduleSpecifier.text, name: e.propertyName?.text ?? name };
  });
  if (hit) return { node: hit, file };
  const app = APPS.find((a) => file.startsWith(`${a.at}/`)), alias = from && app && Object.entries(app.aliases).find(([a]) => from.path.startsWith(a));
  if (from && (from.path.startsWith(".") || alias)) for (const end of ["", ".tsx", ".ts", "/index.ts", "/index.tsx"]) {
    const at = (alias ? resolve(app.at, alias[1] + from.path.slice(alias[0].length)) : resolve(dirname(file), from.path)) + end;
    try { if (/\.tsx?$/.test(at)) { readFileSync(at); return findType(at, from.name, seen); } } catch { /* next */ }
  }
  return null;
}
/// A type's members, following names, `&`, Omit and Partial within the apps. What comes from React or React Native is said by name.
function members(file, type, out = [], also = []) {
  if (!type) return { out, also };
  if (ts.isParenthesizedTypeNode(type)) return members(file, type.type, out, also);
  if (ts.isTypeLiteralNode(type) || ts.isInterfaceDeclaration(type)) {
    for (const m of type.members) if (ts.isPropertySignature(m) || ts.isMethodSignature(m)) out.push({ name: m.name.getText(), required: !m.questionToken, type: ts.isMethodSignature(m) ? oneLine(m.getText()).replace(/^\w+\??/, "") : oneLine(m.type?.getText() ?? "unknown"), node: m.type, file });
  } else if (ts.isIntersectionTypeNode(type)) type.types.forEach((t) => members(file, t, out, also));
  else if (ts.isUnionTypeNode(type)) {
    const each = type.types.map((t) => members(file, t).out);
    for (const list of each) for (const p of list) { const had = out.find((o) => o.name === p.name); if (!had) out.push({ ...p, required: each.every((l) => l.some((q) => q.name === p.name && q.required)) }); else if (had.type !== p.type) had.type = `${had.type} | ${p.type}`; }
  } else if (ts.isTypeReferenceNode(type)) {
    const name = type.typeName.getText();
    if ((name === "Omit" || name === "Pick" || name === "Partial") && type.typeArguments) {
      const inner = members(file, type.typeArguments[0]);
      const keys = type.typeArguments[1]?.getText().match(/"([^"]+)"/g)?.map((k) => k.slice(1, -1)) ?? [];
      out.push(...inner.out.filter((p) => (name === "Omit" ? !keys.includes(p.name) : name === "Pick" ? keys.includes(p.name) : true)).map((p) => (name === "Partial" ? { ...p, required: false } : p)));
      also.push(...inner.also.map((a) => (keys.length ? `${a} (${name === "Omit" ? "without" : "only"} ${keys.join(", ")})` : a)));
    } else {
      const found = findType(file, name);
      if (found) members(found.file, ts.isInterfaceDeclaration(found.node) ? found.node : found.node.type, out, also);
      else also.push(oneLine(type.getText()));
    }
  }
  return { out, also };
}
/// The control a prop gets: choices for a union of words, else by its kind.
function control(p) {
  let t = p.node, file = p.file;
  for (let i = 0; t && ts.isTypeReferenceNode(t) && i < 4; i++) { const f = findType(file, t.typeName.getText()); if (!f || !ts.isTypeAliasDeclaration(f.node)) break; t = f.node.type; file = f.file; }
  if (!t) return {};
  const text = t.getText();
  if (/^(string|boolean|number)$/.test(text)) return { kind: text };
  if (ts.isFunctionTypeNode(t) || /=>/.test(p.type)) return { kind: "function" };
  if (ts.isUnionTypeNode(t)) {
    const parts = t.types.filter((x) => !/^(undefined|null)$/.test(x.getText()));
    if (parts.length && parts.every((x) => ts.isLiteralTypeNode(x) && (ts.isStringLiteral(x.literal) || ts.isNumericLiteral(x.literal)))) return { kind: "choice", options: parts.map((x) => (ts.isStringLiteral(x.literal) ? x.literal.text : Number(x.literal.text))) };
    if (parts.length === 1 && /^(string|boolean|number)$/.test(parts[0].getText())) return { kind: parts[0].getText() };
  }
  return { kind: "object" };
}

// Tokens: the custom properties a component's class names lead to in the app's stylesheets, and those it names itself. A
// React Native component's are what its StyleSheet and its own code read from a theme object (config: theme: "colors").
const rules = new Map();
function cssRules(app) {
  if (rules.has(app.id)) return rules.get(app.id);
  const list = [];
  for (const file of [...new Set([...app.roots.flatMap((r) => walk(join(app.at, r), (n) => n.endsWith(".css"))), ...app.css.map((c) => join(app.at, c))])]) {
    const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const vars = [...body.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
      if (!vars.length) continue;
      // What a rule paints is its last compound; every class on the way has to be this component's.
      for (const one of sel.split(",")) {
        const need = [...one.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]);
        if (need.length && /\.[a-zA-Z][\w-]*[^\s>+~]*$/.test(one.trim())) list.push({ need, vars, module: file.endsWith(".module.css") ? file : null });
      }
    }
  }
  rules.set(app.id, list);
  return list;
}
function tokensOf(app, file, fn) {
  if (!fn) return [];
  if (app.kind === "native") {
    if (!app.theme) return [];
    const theme = new RegExp(`\\b${app.theme}\\.(\\w+)`, "g"), s = parse(file).getText(), out = new Set([...fn.getText().matchAll(theme)].map((m) => m[1]));
    for (const [, u] of fn.getText().matchAll(/\b(?:s|styles)\.(\w+)/g)) { const at = new RegExp(`\\n\\s+${u}: \\{([^}]*)`).exec(s); if (at) for (const [, k] of at[1].matchAll(theme)) out.add(k); }
    return [...out].sort();
  }
  const out = new Set([...fn.getText().matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]));
  const mine = new Set();
  const go = (n) => {
    if (ts.isJsxAttribute(n) && n.name.getText() === "className") for (const [, words] of n.getText().matchAll(/["'`]([^"'`]*)["'`]/g)) for (const w of words.split(/[\s${}]+/)) if (w) mine.add(w);
    ts.forEachChild(n, go);
  };
  go(fn);
  // A CSS module's classes: styles.card.
  const modules = [...parse(file).getText().matchAll(/import\s+(\w+)\s+from\s+["']([^"']+\.module\.css)["']/g)].map(([, name, path]) => ({ name, file: resolve(dirname(file), path) }));
  for (const m of modules) for (const [, c] of fn.getText().matchAll(new RegExp(`\\b${m.name}\\.(\\w+)`, "g"))) mine.add(`${m.file}:${c}`);
  for (const r of cssRules(app)) if (r.need.every((c) => mine.has(r.module ? `${r.module}:${c}` : c))) r.vars.forEach((v) => out.add(v));
  return [...out].sort();
}

/// `web/components/Button.tsx#Button` → what the library knows of it.
export function readComponents() {
  const all = {};
  for (const app of APPS) for (const root of app.roots) for (const file of walk(join(app.at, root), (n) => EXT.test(n) && !/\.(test|spec|stories)\./.test(n))) for (const c of componentsOf(file)) {
    const at = relative(app.at, file), param = c.fn?.parameters?.[0];
    const { out, also } = members(file, param?.type ?? c.props);
    const defaults = {};
    if (param && ts.isObjectBindingPattern(param.name)) for (const e of param.name.elements) if (e.initializer) defaults[(e.propertyName ?? e.name).getText()] = oneLine(e.initializer.getText());
    all[`${app.id}/${at}#${c.name}`] = { name: c.name, app: app.id, file: at, line: c.line, ...(c.context ? { context: true } : {}), ...(c.async ? { server: true } : {}), props: out.filter((p, i) => out.findIndex((q) => q.name === p.name) === i).map((p) => ({ name: p.name, type: p.type, required: p.required, ...(defaults[p.name] ? { default: defaults[p.name] } : {}), ...control(p) })), ...(also.length ? { also: [...new Set(also)] } : {}), tokens: tokensOf(app, file, c.fn ?? c.cls) };
  }
  return all;
}
