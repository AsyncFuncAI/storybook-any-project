// Writes what the pages are made from: generated/components.json (props tables, controls, coverage), foundations.json, and
// library.json, the part of library.config.mjs a reader may see: never its `swap` and `never` lists, which hold real names.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import config from "../library.config.mjs";
import { APPS, LIB, readComponents } from "./components.mjs";
import { writeFoundations } from "./foundations.mjs";
const all = readComponents(), at = (f) => join(LIB, "generated", f);
mkdirSync(at(""), { recursive: true });
writeFileSync(at("components.json"), `${JSON.stringify(all, null, 1)}\n`);
const { name, scope, accent, accentDark, surfaces, sections } = config;
writeFileSync(at("library.json"), `${JSON.stringify({ name, scope: scope ?? "", accent, accentDark, surfaces, sections, apps: APPS.map(({ id, says, kind, dark }) => ({ id, says, kind: kind ?? "web", dark: dark ?? "none" })) }, null, 1)}\n`);
if (!existsSync(at("keys.json"))) writeFileSync(at("keys.json"), "{}\n");
writeFoundations();
const few = (n) => Object.values(all).filter(n).length;
console.log(`${Object.keys(all).length} exported components: ${APPS.map((a) => `${few((c) => c.app === a.id)} in ${a.says}`).join(", ")}${few((c) => c.server) ? `; ${few((c) => c.server)} are async server components` : ""}`);
