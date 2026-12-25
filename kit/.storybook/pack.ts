// Fewer, larger files: hosts limit how many a site may have (library.config.mjs, files). Modules may share a file only when they need exactly the same
// style sheets, so no page ever picks up another page's look. Everything still runs only when a page asks for it
// (strictExecutionOrder), as it did with a file per module. Small pictures travel inside the code that shows them.
import { createHash } from "node:crypto";
import type { Plugin } from "vite";

const isCss = (id: string) => /\.css($|\?)/.test(id) && !/[?&](url|raw|inline)\b/.test(id);
/// Big, and wanted by one panel only.
const ALONE = /node_modules\/axe-core\//;

export function pack(): Plugin {
  const at = new Map<string, string>();
  return {
    name: "library-pack",
    apply: "build",
    buildEnd() {
      at.clear();
      const ids = [...this.getModuleIds()], info = new Map(ids.map((id) => [id, this.getModuleInfo(id)!]));
      const reach = (from: string) => {
        const seen = new Set<string>(), todo = [from];
        while (todo.length) { const id = todo.pop()!; if (seen.has(id)) continue; seen.add(id); todo.push(...(info.get(id)?.importedIds ?? [])); }
        return seen;
      };
      const entries = ids.filter((id) => info.get(id)!.isEntry);
      const first = new Set(entries.flatMap((id) => [...reach(id)]));
      const styles = new Map(ids.map((id) => [id, [...reach(id)].filter(isCss).sort().join("|")]));
      // Which app a page belongs to, handed down to all it uses.
      const phones = new Set<string>(), others = new Set<string>(), started = new Set<string>();
      for (const id of new Set(ids.flatMap((i) => info.get(i)!.dynamicallyImportedIds))) {
        const story = /\.stories\.tsx/.test(id), phone = /\.native\.stories|\/mocks\/native\//.test(id);
        for (const m of reach(id)) { (phone ? phones : others).add(m); if (story) started.add(m); }
      }
      for (const id of ids) {
        if (isCss(id) || ALONE.test(id) || info.get(id)!.isEntry) continue;
        const look = styles.get(id) ? createHash("sha256").update(styles.get(id)!).digest("hex").slice(0, 6) : "plain";
        if (first.has(id)) { at.set(id, `base-${look}`); continue; }
        const app = phones.has(id) ? (others.has(id) ? "both" : "phone") : "desk";
        at.set(id, look === "plain" ? `${started.has(id) ? "page" : "later"}-${app}` : `page-${look}`);
      }
      const n: Record<string, number> = {};
      for (const g of at.values()) n[g] = (n[g] ?? 0) + 1;
      if (process.env.PACK_SAYS) console.log(JSON.stringify(n));
    },
    config: () => ({ build: { assetsInlineLimit: (file: string, body: Buffer) => /\.(webp|png|svg)$/.test(file) ? body.length < 30_000 : undefined, rollupOptions: { output: { strictExecutionOrder: true, codeSplitting: { includeDependenciesRecursively: false, groups: [{ name: (id: string) => at.get(id) ?? null }] } } } } } as never),
  };
}
