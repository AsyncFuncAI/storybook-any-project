---
name: storybook-any-project
description: Turn any React, Next.js, Tauri/Electron or React Native/Expo project into a complete, published component library (a Storybook) drawn from its own source. Every component and its states, live props, light and dark, foundations, clickable end-to-end flows, coverage measured by script, safe to make public and quick to load. Use when someone asks to storybook a project, make a component library, UI catalogue or design system site of an app, document every component, or show all of an app's UI in one place. Not for designing new components or drawing mockups.
---

# Storybook any project

You make a site where every part of an app can be seen and pressed: the real components, imported from the project's own
source, with made-up data. A kit does the machinery (finding components, props tables, stand-ins, checks, speed). Your work
is judgement: what the app needs round it, what each component is for, which states matter, and whether it looks right.

Five rules decide whether the result is any good:

1. **Real, not redrawn.** A story imports the component from the app. Never copy one or restyle it to look right.
2. **The project isn't edited.** Everything lives in one new folder, `storybook/`. What gets in the way is solved there.
3. **Measured, not claimed.** A script lists every exported component. Each is covered, part of another, or has a true
   reason. The final build stops until all are settled.
4. **Look at it.** The checks catch errors, not ugliness: a page with none of its styles passes them all. Read the contact
   sheets of every section and compare with the running app.
5. **Only made-up data.** Assume it will be public: no real people, customers, keys, private addresses.

## 1. Before you start

Read the project's own rules (AGENTS.md, CLAUDE.md, README) and see how it runs. Settle, from the request or by a sensible
default you say aloud: which apps (default: all with a screen), and where it ends up (default: a folder; publish only if
asked). If the folder has work that isn't committed, or others work in it, use a fresh clone or a worktree.

Needs: Node 22 or later, Google Chrome or Playwright's, and about 1 GB free. On a small or busy machine use another.

Size it with the dry run in step 2. Under about 60 components, do it alone. Over that, do steps 2 and 3 alone, then fan out.

## 2. Start

```
node <this skill>/scripts/start.mjs <project> --name "Product" --dry     # what it found; writes nothing
node <this skill>/scripts/start.mjs <project> --name "Product"           # writes <project>/storybook
cd <project>/storybook && npm install --legacy-peer-deps && npm run extract
```

`--apps apps/web,apps/phone` picks the apps, `--only components/ui,components/billing` a part of one, `--out` another folder. With
`--only`, write `scope` in the config as a person would say it: the first page and the coverage text use it. It prints what it could not settle: packages of the
project's own, imports no package.json names, phone packages with no stand-in. Vue, Svelte and others: see the end of
`references/foundation.md` first.

## 3. The foundation, alone

Read `references/foundation.md`. Correct the guesses in `library.config.mjs` (sections named as a user would name them, the
accent colours, `public`, `dark`, `swap`, `never`), write each app's `setup/<app>.tsx` (styles, providers, sample data) and
the stand-ins, then finish one story of each kind: a button, something that opens over the page, a whole screen, one per app.

```
node scripts/build.mjs --draft                                    # the whole site, before coverage is complete
node scripts/check-stories.mjs dist/site --shots shots --sheet    # opens every story, prints contact sheets
```

Then measure those few against the running app (below). Contact sheets look fine with a border too many or the wrong grey;
the comparison doesn't. Don't go on until they match: every mistake here is repeated by everyone after.

```
node scripts/compare.mjs <story id> "<selector here>" http://localhost:3000/<page> "<selector there>"    # boxes, styles, both pictures
```

Run the app locally with made-up data, from a copy if its folder must stay clean: its own dev server, with a small server
of yours answering for its API, and `--cookie` for a session. Never a live account. If it can't be run, compare by eye with
what you can see of it, and say in the report that it wasn't measured.

## 4. Write the stories

`CONTRIBUTING.md` in the new folder is the guide, for you and for anyone you hand work to. Get the list with
`node scripts/coverage.mjs --only=<text in the id or path>`.

To fan out (when you can start other agents, and the size warrants it): split by section, at most 4 at a time, each owning its own
`stories/<section>/` folders and nothing else. Shared files stay yours. Use the worker brief in `references/briefs.md`,
with the exact component ids. When one returns, look at its contact sheets yourself, and send back what looks wrong. Don't
end your turn while any are running.

Then the flows, which people like most: three to eight whole jobs a user does, pressed through in the real screens; one is enough
for a small part of an app. A flow needs a whole screen. If the screen itself can't be drawn, or is outside the part asked for,
put its real parts together in the story and say so in its `notes`.

## 5. Finish

```
npm run build                                                     # stops if a component has no standing
node scripts/measure-keys.mjs dist/site && npm run build          # what Tab reaches, shown on each page: the second build puts it in
node scripts/check-stories.mjs dist/site --part 1/4               # every story, light and dark (light only when `dark` is "none"): run the 4 parts side by side
node scripts/check-pages.mjs dist/site                            # every docs page and link
node scripts/check-flows.mjs dist/site                            # every flow, at 1440 and 390
node scripts/check-flows.mjs dist/site --by-hand                  # the same with a real mouse and keyboard
node scripts/check-stories.mjs dist/site --match <a few> --axe    # accessibility
node scripts/audit.mjs dist/site                                  # keys, names, local paths, private hosts
```

The build also makes it quick to load (`scripts/speed.mjs`: small pictures, early hints, files kept for the next visit).
After it, check once as a returning visitor: `check-stories.mjs dist/site --warm --themes light`.

- **Read** what the audit lists under email addresses and web hosts. It fails on what it knows; only you know what is private.
- **Compare** a dozen key components with the running app, with `compare.mjs` (all of them when there are fewer).
- **Fixed something?** Build again and run the checks again: they look at the built site, not the source.
- **Review**: for a big library, one fresh reviewer who gets the brief and the site, not your opinion
  (`references/briefs.md`). Fix what matters, once.
- **Unchanged**: `git status` shows only the new folder.

## 6. Hand over

`dist/site` runs from any file server. Publish only if asked, and to the place asked for. With the sharenow skill, publish
exactly that folder. It holds a robots.txt and a noindex tag, but anyone with the link can open it: say so. Then open the live address
yourself, press through a page and a flow, and time a first and a second visit.

Report briefly: the link or folder, how many components and states, coverage in numbers, what could not be drawn and why,
what was checked, what wasn't. If a check was skipped or failed, say it. Remove `node_modules`, `dist` and `shots` when they
are no longer needed. Leave committing to the person unless they asked.

To refresh it later: `npm install --legacy-peer-deps && npm run extract && node scripts/coverage.mjs --check` names every component that is
new. Add those, then steps 5 and 6.
