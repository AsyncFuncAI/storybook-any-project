# The foundation

The goal: one story of each kind, drawing exactly as in the app, light and dark. Then the rest is quick.

## How the kit fits together

| Path | What it is | Whose |
|---|---|---|
| `library.config.mjs` | The apps, where a component is seen (`surfaces`), sidebar sections, names to swap or refuse | yours |
| `setup/<app>.tsx` | The app's styles, providers and sample data. `Stage` wraps every story; `load` runs first | yours |
| `mocks/` | Stand-ins, named in the config's `stand` | yours |
| `lib/samples.ts` | Invented people and records everyone shares | yours |
| `stories/<section>/` | The stories | one owner each |
| `lib/`, `.storybook/`, `scripts/` | The machinery. Change it only for a fault, and say so in the report | the kit's |
| `generated/`, `coverage.json` | Written by scripts. Never by hand | scripts |

`library.config.mjs` holds real names in `swap` and `never`, so nothing that reaches the browser may import it. Browser code
reads `generated/library.json`.

## The config, field by field

- `scope`: empty for the whole app. For a part of it, which part, in a person's words. `roots` then names just those folders.
- `sections`: the starter guesses from folder names. Rename to what a person sees ("Billing", "Chat", "Settings"), 6 to 16
  of them for a whole app, fewer for a part, one plain line each. Titles must start with one of these.
- `surfaces`: a place a component is seen. Add one when the same component differs there (a desktop app and the web, a
  phone's browser). `width` draws it that wide.
- `css`: every sheet the app loads, in its order. Look for sheets linked by address and for ones imported deep in a layout. The starter
  puts a sheet linked in `<head>` first and one linked in `<body>` last. Check it in the running app (`document.styleSheets`): where two
  rules tie the later sheet wins, and no check here can see that it is wrong. `setup/<app>.tsx` imports them in the same order.
- `public`: what `/images/x.png` and `/fonts/x.woff2` point at. It is copied whole and published, so name only the parts
  needed: `[{ from: "public/assets", to: "assets" }]`. API descriptions, exports and internal files have ended up here.
  For a few fonts or pictures the CSS asks for at `/assets/...`, a `swap` to a relative address lets the build carry just those:
  `[/url\("\/assets\//g, 'url("./assets/']`, for a sheet that sits beside `assets/`.
- `dark`: how the app itself turns dark. `"none"` when it has no dark look: it is then always shown light.
- `swap`: `[[/Real Customer/g, "Northwind"]]`, applied as source is read. For names in the app's own sample code.
- `never`: `[/real customer/i]`. The audit fails if one is in the build. Put the real domain, team names and test accounts here.
  Use whole names: a short word also matches the code of Storybook and other packages (`/acme/` also finds `AcmeParser`).
- `stand`: a stand-in for a package or one of the app's files: `{ "lib/api.ts": "mocks/api.ts", "some-package": "mocks/x.ts" }`.

## Data: the first that works

1. **Props.** Most components take what they show. Nothing else needed.
2. **A provider in `Stage`** with a made-up store, query client or user.
3. **Answers for its own server**, in setup or in a story: `import { answer } from "../lib/net"` then
   `answer("/api/me", { name: "Sam Rivera" })`, `answer("/api/items/*", (url) => ...)`, or a status as the third argument for error states.
   A function may return a promise: `new Promise(() => {})` never comes, for a state that is still loading.
4. **`stand`** for a module that opens sockets, needs a key, or runs only on a server.

Nothing leaves the page: requests elsewhere are refused, remote pictures become samples, links go nowhere. An address the
app asks itself for and nobody answered is a 404, and the checks fail on it.

## By kind of project

**Vite, Create React App, plain React.** Usually only styles and providers. Env values: put made-up ones on
`globalThis.__LIB_ENV__` in setup, before the app's modules load. `import.meta.env.VITE_X`: add a `define` in `shared()` in
`.storybook/source.ts`.

**Next.js.** Links, images, navigation, dynamic, headers and fonts have stand-ins. `place("/app/projects", { id: "1" }, "tab=all")`
from `mocks/next/navigation` sets where the page thinks it is (in a decorator). `next/font/google` becomes a system font: put
the app's real font files in `public/` and an `@font-face` in setup, or the whole library is in the wrong typeface.
Server actions (`"use server"`): `stand` the file with functions that answer after a moment. Let the made-up data decide how: an
account called `acct_slow` waits, `acct_declined` fails. Then stories on one page don't disturb each other.
*Async server components* (the extract step counts them) can't run in a browser. In order: draw the client parts they are made
of and note the page itself as "cannot render", with that reason. Or, when the page is worth showing whole, put its real parts
together in a story, with sample data, and say so in its `notes`. A server page that isn't async usually draws as it is.

**Tailwind.** The starter writes `postcss.config.mjs` for version 3 or 4, reading the app's own files. If its plugins or presets
aren't found, add them to this folder's package.json. Unstyled components with no errors means it found no classes: check the paths.

**Tauri, Electron.** The renderer is a web app whose bridge is missing. `stand` the bridge (`@tauri-apps/api/core`, the
preload's `window.api`) with a small file that answers each command with sample data, and list unanswered commands on the console, so the
checks fail on them. Give the desktop app and its web build two surfaces if both exist.

**React Native, Expo.** Drawn by React Native for Web in a phone frame; stories are named `<name>.native.stories.tsx`.
Common Expo packages have stand-ins in `mocks/native`; write others and name them in `stand`. What the system itself draws
(native sheets, maps, glass, widgets, live activities) can't be drawn: leave it plain and say so, or take a picture from a
simulator with sample data and use `<Captured>`, labelled as one. Never pass a browser drawing off as native.
`theme` in the config is the name its code reads colours from, for the tokens list.

**A monorepo.** One library for all apps, each an entry in `apps`. A page holds one app's styles at a time, so a story file
belongs to one app. Shared UI packages count as an app of their own if they have components. `file:` and `workspace:` packages: an
alias to their source (`aliases: { "@acme/ui": "../../packages/ui/src/index.ts" }`) beats installing them.

**Vue, Svelte, Angular, Solid.** The component finder, props tables and stage are for React only. Say so. Storybook itself supports
them: start from its own installer, and carry over the method here (setup, sections, coverage list, checks, audit). `scripts/`
check-stories, check-pages, audit and speed work on most static Storybooks after small changes. Web components and plain HTML too.

## When it goes wrong

| What you see | What it nearly always is |
|---|---|
| No styles at all, no errors | A missing sheet in `css`, or Tailwind finding no files |
| Huge, or oddly placed | Its styles expect parents: `look.inside: "settings>pane"`. Grep the CSS for its class |
| The app's grid or columns squeeze the piece | The parent in `look.inside` is also the page's layout. In a sheet setup imports last, undo only its layout: `.lib-stage .lib-inside.shell { display: block }` |
| Tokens page shows values the app doesn't | It reads `:root`. An app that changes them on a wrapper needs a line in that page's `notes` |
| Hundreds of errors from `tsc` | It isn't set up for the app's own files or aliases. The build and the checks are the test here |
| Pale text on white in dark | The app has no dark look: `dark: "none"` |
| "Cannot read properties of undefined" as the page loads | Files that import each other in a ring. Import first, at the top of the story, the module the app itself loads first |
| "X is not exported by mocks/..." | A stand-in lacks a name. Add it to the stand-in |
| "Failed to resolve import" | Not in this folder's package.json: add it at the app's version, or `stand` it |
| Two copies of React, "invalid hook call" | The project's node_modules was used for react: keep versions equal here and there |
| Never drew | It waits for an answer nobody gives: a provider, a request, a socket |
| Fine alone, broken on the docs page | It draws over the window: `look.overlay: true` with a `height` |
