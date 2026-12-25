// What lets Storybook draw an app's own source without touching it: its aliases, its packages resolved from here when it
// has none installed, stand-ins for what only its real home has (mocks/), and real words in its samples swapped.
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin, UserConfig } from "vite";
import config from "../library.config.mjs";

const here = dirname(fileURLToPath(import.meta.url));
export const LIB = resolve(here, "..");
const ANCHOR = join(LIB, "package.json");
type App = { id: string; dir: string; kind?: string; aliases?: Record<string, string>; stand?: Record<string, string> };
const APPS = (config.apps as App[]).map((a) => ({ ...a, at: resolve(LIB, a.dir) }));
const inside = (file: string | undefined, folder: string) => !!file && file.replace(/\?.*$/, "").startsWith(`${folder}/`);
// The kit may sit inside the app: its own files are not the app's.
const appOf = (file?: string) => (file && !inside(file, LIB) && !file.includes("/node_modules/") ? APPS.filter((a) => inside(file, a.at)).sort((a, b) => b.at.length - a.at.length)[0] : undefined);
const bare = (id: string) => /^(@?[a-z][\w.-]*)(\/|$)/i.test(id) && !id.startsWith("node:");
const mock = (name: string) => resolve(LIB, "mocks", name);

/// Next.js, for a page with no server behind it.
const NEXT: Record<string, string> = {
  "next/link": "next/link.tsx", "next/image": "next/image.tsx", "next/navigation": "next/navigation.ts", "next/router": "next/navigation.ts", "next/dynamic": "next/dynamic.tsx",
  "next/script": "next/nothing.tsx", "next/head": "next/nothing.tsx", "next/headers": "next/server.ts", "next/cache": "next/server.ts", "next/server": "next/server.ts", "next/font/local": "next/font.ts",
};
/// Google's fonts would be fetched: the names an app imports become plain ones. Give the app its real font files in setup/.
const FONTS = /import\s*\{([^}]*)\}\s*from\s*["']next\/font\/google["'];?/g;
const plainFonts = (code: string) => code.replace(FONTS, (_all, names: string) => names.split(",").map((n) => n.trim().split(/\s+as\s+/).at(-1)).filter(Boolean).map((n) => `const ${n} = () => ({ className: "", variable: "", style: { fontFamily: "system-ui, sans-serif" } });`).join(" "));
/// The native packages and what stands in for each.
const NATIVE: Record<string, string> = {
  "react-native": "native/react-native.tsx", "react-native-safe-area-context": "native/safe-area.tsx",
  "expo-image": "native/expo-image.tsx", "expo-router": "native/expo-router.tsx", "expo-router/react-navigation": "native/expo-router.tsx",
  "expo-glass-effect": "native/expo-glass-effect.tsx", "expo-status-bar": "native/expo-status-bar.tsx", "expo-audio": "native/expo-audio.ts",
  "expo-file-system": "native/expo-file-system.ts", "expo-secure-store": "native/expo-secure-store.ts", "expo-modules-core": "native/expo-modules-core.ts",
  expo: "native/expo-modules-core.ts", "expo/fetch": "native/expo-fetch.ts", "react-native-webrtc": "native/quiet.ts",
  ...Object.fromEntries(["clipboard", "crypto", "application", "device", "document-picker", "image-picker", "image-manipulator", "font", "haptics", "linking", "web-browser", "sharing", "splash-screen", "updates", "notifications", "calendar", "contacts", "location"].map((n) => [`expo-${n}`, "native/expo-small.ts"])),
};
const isFile = (f: string) => existsSync(f) && statSync(f).isFile();
const ENDS = ["", ".tsx", ".ts", ".jsx", ".js", ".mjs", "/index.tsx", "/index.ts", "/index.jsx", "/index.js"];

export function appSource(): Plugin {
  return {
    name: "library-app-source",
    enforce: "pre",
    async resolveId(source, importer) {
      const [id, query = ""] = source.split("?"), app = appOf(importer), tail = query && `?${query}`;
      // Every "server-only" guard is answered with nothing.
      if (id === "server-only" || id === "client-only") return mock("empty.ts");
      if (app) {
        if (app.stand?.[id]) return resolve(LIB, app.stand[id]);
        for (const [from, to] of Object.entries(app.aliases ?? {})) if (id.startsWith(from)) {
          const file = resolve(app.at, to + id.slice(from.length)), hit = ENDS.map((e) => file + e).find(isFile);
          if (!hit) continue;
          // A module of the app's can be stood in for by its path too: { "lib/api.ts": "mocks/api.ts" }.
          const own = app.stand?.[hit.slice(app.at.length + 1)];
          return own ? resolve(LIB, own) : hit + tail;
        }
        if (id.startsWith(".") && app.stand) {
          const hit = ENDS.map((e) => resolve(dirname(importer!.split("?")[0]), id) + e).find(isFile), own = hit && app.stand[hit.slice(app.at.length + 1)];
          if (own) return resolve(LIB, own);
        }
      }
      if ((app || inside(importer, resolve(LIB, "stories")) || inside(importer, resolve(LIB, "setup"))) && NEXT[id.replace(/\.js$/, "")]) return mock(NEXT[id.replace(/\.js$/, "")]);
      const native = app?.kind === "native" || (APPS.some((a) => a.kind === "native") && (inside(importer, resolve(LIB, "stories")) || inside(importer, resolve(LIB, "setup"))));
      const known = NATIVE[id] ?? (id.startsWith("expo-") ? NATIVE[id.split("/")[0]] : undefined);
      if (native && known) return mock(known);
      if (app?.kind === "native" && /\.(png|webp|jpe?g)$/.test(id) && id.startsWith(".")) {
        // A picture kept only as @2x and @3x files: Metro picks one, a page takes the largest.
        const file = resolve(dirname(importer!.split("?")[0]), id), hit = ["", "@3x", "@2x"].map((d) => file.replace(/(\.\w+)$/, `${d}$1`)).find(existsSync);
        if (hit) return hit;
      }
      // Native libraries' own web builds get plain React Native for Web.
      if (id === "react-native" && APPS.some((a) => a.kind === "native")) return mock("native/rn-lib.ts");
      if (id.startsWith("react-native/Libraries/") || id === "@react-native/assets-registry/registry") return mock("native/quiet.ts");
      if (app && bare(id)) return (await this.resolve(source, ANCHOR, { skipSelf: true })) ?? null;
      return null;
    },
    async transform(code, rawId) {
      const id = rawId.split("?")[0], app = appOf(id);
      if (!app || !/\.(tsx?|jsx?|mjs|json|css)$/.test(id)) return null;
      let out = code;
      for (const [from, to] of config.swap as [RegExp | string, string][]) out = out.replaceAll(from as string, to);
      if (app.kind !== "native" || !/\.[tj]sx?$/.test(id)) { out = plainFonts(out); return out === code ? null : { code: out, map: null }; }
      out = out.replace(/process\.env\.(EXPO_PUBLIC_\w+)/g, "(globalThis.__PHONE_ENV__ ?? {}).$1").replace(/\b__DEV__\b/g, "true");
      // Metro's require() as imports.
      const imports: string[] = [], names = new Map<string, string>();
      out = out.replace(/(?<![\w.])require\((["'])([^"']+)\1\)/g, (_all, _q, path: string) => {
        let name = names.get(path);
        if (!name) {
          names.set(path, (name = `__req${names.size}`));
          imports.push(/\.(png|webp|jpe?g|gif|wav|mp3|m4a|caf|ttf|otf|mp4|svg)$/.test(path) ? `import ${name} from ${JSON.stringify(path)};` : `import * as ${name} from ${JSON.stringify(path)};`);
        }
        return name;
      });
      if (imports.length) out = `${imports.join(" ")} ${out}`;
      if (/reanimated|worklet/.test(out) && existsSync(join(LIB, "node_modules/react-native-worklets"))) {
        const { transformAsync } = await import("@babel/core");
        const made = await transformAsync(out, { filename: id, babelrc: false, configFile: false, sourceMaps: false, retainLines: true, parserOpts: { plugins: ["typescript", ...(id.endsWith("x") ? (["jsx"] as const) : [])] }, plugins: [["react-native-worklets/plugin", { disableSourceMaps: true, omitNativeOnlyData: true, relativeSourceLocation: true }]] });
        out = made?.code ?? out;
      }
      return { code: out, map: null };
    },
  };
}

const anyNative = APPS.some((a) => a.kind === "native");
/// Style sheets a package ships (@import "tailwindcss"): the library's own copy, so an app needs nothing installed.
function styles() {
  const { dependencies = {}, devDependencies = {} } = JSON.parse(readFileSync(join(LIB, "package.json"), "utf8"));
  return Object.keys({ ...dependencies, ...devDependencies }).flatMap((name) => {
    const at = join(LIB, "node_modules", name);
    if (!existsSync(join(at, "package.json"))) return [];
    const p = JSON.parse(readFileSync(join(at, "package.json"), "utf8")), root = p.exports?.["."], sheet = p.style ?? root?.style ?? (typeof root === "string" && root.endsWith(".css") ? root : null);
    if (typeof sheet !== "string") return [];
    const word = name.replace(/[/.]/g, "\\$&");
    return [{ find: new RegExp(`^${word}$`), replacement: join(at, sheet) }, { find: new RegExp(`^${word}/(.+\\.css)$`), replacement: `${at}/$1` }];
  });
}
export const shared = (): UserConfig => ({
  // The library's own, for every file: an app's may leave JSX as it is (Next.js does), which nothing here could run.
  tsconfig: join(LIB, "tsconfig.json"),
  resolve: { alias: styles(), dedupe: ["react", "react-dom", "zustand"], ...(anyNative ? { extensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".mjs", ".js", ".jsx", ".json"] } : {}) },
  // process.env is read by many apps; a page has none. Add the names the app needs in setup/, with made-up values.
  define: { ...(anyNative ? { __DEV__: "false", "process.env.JEST_WORKER_ID": "undefined", "process.env.EXPO_OS": '"ios"', global: "globalThis" } : {}), "process.env": "(globalThis.__LIB_ENV__ ?? {})" },
  build: { sourcemap: false, chunkSizeWarningLimit: 6000 },
  server: { fs: { allow: [LIB, ...APPS.map((a) => a.at)] } },
});
export const readApp = (id: string, file: string) => readFileSync(join(APPS.find((a) => a.id === id)!.at, file), "utf8");
