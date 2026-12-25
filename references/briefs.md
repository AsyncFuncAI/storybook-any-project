# Briefs to hand out

Fill in what is in angle brackets. An agent knows only what its brief says.

## A worker, for some sections

> You are adding stories to a component library of <product>, in `<absolute path>/storybook`. It draws the app's real components from
> `<app paths>`, which you must not edit.
>
> Read `CONTRIBUTING.md` there first, then these finished examples: `<two or three story files>`.
>
> Yours: `stories/<section>/` and `stories/<section>/` only. Others are working in the other folders at the same time. If something in
> `lib/`, `setup/`, `mocks/`, `library.config.mjs` or `package.json` has to change, don't change it: work round it if you can, and
> say in your report exactly what is needed.
>
> Settle every one of these components (a page, "part of" another, or a coverage note with a true reason):
> `<the ids from coverage.mjs --only>`
>
> For each: read its source and where it is used, then show every state that looks different. Only invented data.
> Build your own part into your own folder: `node scripts/build.mjs dist/<name> --stories "<section>/**/*.stories.tsx"`, then
> `node scripts/check-stories.mjs dist/<name> --shots shots/<name> --sheet`. Open every contact sheet it prints and look: is it
> styled, the right size, what the app would show? Fix until it is.
>
> You are done when `node scripts/coverage.mjs --only=<your ids' common text>` lists none of yours and every story passes, light and dark. Report:
> pages and states made, what could not be drawn and why, what needs changing in shared files, anything in the app that looked broken. No long account.

## The flows

> As above, but yours is `stories/flows/`. Make these jobs: `<job: where it starts, what the person does, how it ends>`. Each is a
> `<Flow walk={...}/>` over whole-screen stories (`<ids>`). Check with `check-flows.mjs dist/<name>` and again with `--by-hand`.

## A lead, when the whole job is handed over

> Use the skill `storybook-any-project` on `<project path>` and carry it to the end. Work in `<clone or worktree>`. Apps: `<which>`.
> Real names that must not appear: `<list, for swap and never>`. Commit locally only / not at all. Don't push, deploy or publish: hand over
> `dist/site` and a `REPORT.md` (counts, coverage, what could not be drawn and why, checks with results, known gaps).
> At most 4 other agents at once. Say where you are at each milestone.

## A reviewer, fresh

> Here is a component library, built in `<dist/site path>`, of the app in `<app paths>`. It was asked for as: `<the person's own words>`.
> Serve it and use it as someone new to the product would. Then check 15 components of your choosing, across all sections, against the source:
> do they look as the app draws them, are the states real, are the words on the page true? Try three flows. Look for anything private.
> List only what is wrong, worst first, each with the page and what you saw. Don't change anything.
