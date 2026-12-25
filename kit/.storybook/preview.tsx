import "../lib/net";
import "../lib/library.css";
import type { ArgTypes, Preview } from "@storybook/react-vite";
import * as React from "react";
import { useEffect } from "react";
import { Container, followLook } from "../lib/Container";
import { Page } from "../lib/Page";
import { appOf, SURFACES, type About, type Look, type Surface } from "../lib/about";
import type { Setup } from "../lib/setup";
import components from "../generated/components.json";
import library from "../generated/library.json";

type Known = Record<string, { props: { name: string; type: string; required: boolean; default?: string; kind?: string; options?: (string | number)[] }[] }>;
const known = components as unknown as Known;
document.documentElement.style.setProperty("--lib-accent", library.accent);
document.documentElement.style.setProperty("--lib-accent-dark", library.accentDark);
// One file per app: its styles, its providers, its sample data (setup/<app>.tsx).
const SETUPS = import.meta.glob<{ default: Setup }>("../setup/*.tsx");
const setupOf = (app: string) => SETUPS[`../setup/${app}.tsx`]();

// Examples press themselves open as a page loads. Until the reader touches the page, what they focus must not drag it there.
const still = globalThis as { __LIB_STILL__?: boolean };
if (still.__LIB_STILL__ === undefined) {
  still.__LIB_STILL__ = true;
  for (const e of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(e, (at) => { if (at.isTrusted) still.__LIB_STILL__ = false; }, { capture: true, passive: true });
  const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (o?: FocusOptions) { focus.call(this, still.__LIB_STILL__ ? { ...o, preventScroll: true } : o); };
}

followLook();

// An app's styles are page-wide, so a page holds one app at a time.
const held = globalThis as { __LIB_APP__?: string };
function settle(app: string) {
  if (held.__LIB_APP__ && held.__LIB_APP__ !== app) { location.reload(); return new Promise<void>(() => {}); }
  held.__LIB_APP__ = app;
}
const SURFACE_CHOICES = Object.entries(SURFACES).filter(([id]) => id !== "captured").map(([value, s]) => ({ value, title: s.name }));

// An app with no dark look is always shown in its light one, whatever the page round it wears.
const DARK = Object.fromEntries(library.apps.map((a) => [a.id, a.dark !== "none"])), ANY_DARK = Object.values(DARK).some(Boolean);

const preview: Preview = {
  tags: ["autodocs"],
  globalTypes: {
    ...(ANY_DARK ? { theme: { description: "Light or dark", toolbar: { title: "Light", icon: "sun", dynamicTitle: true, items: [{ value: "light", title: "Light", icon: "sun" }, { value: "dark", title: "Dark", icon: "moon" }] } } } : {}),
    ...(SURFACE_CHOICES.length > 1 ? { surface: { description: "Where it is shown, for what several share", toolbar: { title: SURFACE_CHOICES[0].title, icon: "browser", dynamicTitle: true, items: SURFACE_CHOICES } } } : {}),
  },
  initialGlobals: { theme: "light", surface: SURFACE_CHOICES[0]?.value },
  parameters: {
    layout: "fullscreen",
    backgrounds: { disable: true },
    controls: { expanded: true, sort: "requiredFirst" },
    viewport: { options: { phone: { name: "A phone's browser", styles: { width: "390px", height: "780px" }, type: "mobile" }, narrow: { name: "Narrow window", styles: { width: "720px", height: "800px" }, type: "tablet" }, desk: { name: "Desk, 1440", styles: { width: "1440px", height: "900px" }, type: "desktop" } } },
    docs: { page: Page, container: Container, canvas: { sourceState: "none" }, codePanel: false },
    a11y: { test: "off" },
  },
  argTypesEnhancers: [
    (context) => {
      const about = context.parameters.about as About | undefined;
      const mine = known[about?.covers[0] ?? ""];
      if (!about) return context.argTypes;
      const out: ArgTypes = {};
      // A value that holds functions (an open account, a set of actions) has nothing to edit, and would print them.
      const holds = (v: unknown, deep = 0): boolean => typeof v === "function" || (!!v && typeof v === "object" && deep < 4 && !React.isValidElement(v) && Object.values(v).some((x) => holds(x, deep + 1)));
      for (const p of mine?.props ?? []) {
        const control = p.kind === "string" ? { control: { type: "text" } } : p.kind === "boolean" ? { control: { type: "boolean" } } : p.kind === "number" ? { control: { type: "number" } } : p.kind === "choice" ? { control: { type: "select" }, options: p.options } : p.kind === "function" ? { control: false } : p.name === "children" ? { control: { type: "text" } } : { control: { type: "object" } };
        const given = (context.initialArgs as Record<string, unknown>)?.[p.name];
        if (React.isValidElement(given) || Array.isArray(given) && given.some((g) => React.isValidElement(g)) || holds(given)) Object.assign(control, { control: false });
        out[p.name] = { name: p.name, description: about?.props?.[p.name], ...control, table: { type: { summary: p.type }, ...(p.default ? { defaultValue: { summary: p.default } } : {}) }, type: { name: "other", value: p.type, required: p.required }, ...context.argTypes[p.name] } as never;
      }
      return out;
    },
  ],
  loaders: [
    async ({ parameters }) => {
      const app = appOf(parameters.about as About | undefined);
      if (!app) return {};
      await settle(app);
      const setup = (await setupOf(app)).default;
      await setup.load?.();
      return {};
    },
  ],
  decorators: [
    (Story, { parameters, globals, viewMode, loaded }) => <Shown about={parameters.about as About | undefined} at={parameters.on as Surface | undefined} look={(parameters.look as Look) ?? {}} globals={globals} label={viewMode !== "docs" && !/[?&]bare=1/.test(location.search)} key={`${globals.surface}`}><Story {...(loaded as object)} /></Shown>,
  ],
};
export default preview;

const Stages = Object.fromEntries(library.apps.map((a) => [a.id, React.lazy(() => setupOf(a.id).then((m) => ({ default: m.default.Stage })))]));
function Shown({ about, at, look, globals, label, children }: { about?: About; at?: Surface; look: Look; globals: Record<string, unknown>; label: boolean; children: React.ReactNode }) {
  const app = appOf(about), page = globals.theme === "dark" && ANY_DARK ? "dark" : "light", theme = app && !DARK[app] ? "light" : page;
  document.documentElement.dataset.libTheme = page;
  useEffect(() => { if (!app) document.body.dataset.shown = "true"; }, []);
  if (!about) return <>{children}</>;
  // The toolbar chooses between the surfaces a component has; one with a single surface is always on it.
  const chosen = String(globals.surface) as Surface;
  const on: Surface = at ?? (about.surfaces.includes(chosen) ? chosen : about.surfaces[0]);
  const Stage = app ? Stages[app] : null;
  return (
    <>
      {label ? <Label about={about} on={on} fixed={!!at} /> : null}
      <React.Suspense fallback={null}>
        {Stage ? <Lit on={theme !== page}><Stage look={look} surface={on} theme={theme}><Drawn />{children}</Stage></Lit> : children}
      </React.Suspense>
    </>
  );
}
const Lit = ({ on, children }: { on: boolean; children: React.ReactNode }) => (on ? <div className="lib-lit">{children}</div> : <>{children}</>);
/// Says the story is on the page, once its app's setup and stage are: the checks wait for it.
function Drawn() { useEffect(() => { document.body.dataset.shown = "true"; }, []); return null; }
function Label({ about, on, fixed }: { about: About; on: Surface; fixed: boolean }) {
  const shared = !fixed && about.surfaces.length > 1;
  return (
    <div className="lib-label" data-surface={on}>
      <b>{SURFACES[on].says}</b>
      {shared ? <span>{about.surfaces.map((s) => SURFACES[s].name).join(" and ")} share this one. Switch in the toolbar.</span> : null}
    </div>
  );
}
