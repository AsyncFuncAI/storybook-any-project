# Adding to this component library

The app's components, drawn from its own source. Nothing here redraws a component: a story imports the real one. The app's
code is never edited; what gets in the way is solved in this folder.

| Path | What it is |
|---|---|
| `lib/about.ts` | What a component's page says and how its stage looks (`about({...})`, `look`). Read it first |
| `lib/samples.ts` | Invented people, `LONG` words, `NOW` and `ago(min)` |
| `lib/net.ts` | `answer("/api/x", {...})`: what the app's own server would say |
| `lib/Flow.tsx` | `<Flow walk={{...}} />`: a whole job, pressed through |
| `setup/<app>.tsx` | The app's styles, providers and sample data |
| `generated/components.json` | Every component with its props and tokens |

## A story file

```tsx
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { about } from "../../lib/about";
import { LONG } from "../../lib/samples";

const meta = {
  title: "Primitives/Web app/Confirm dialog",        // <section>/<surface name>/<name>, both as in library.config.mjs
  component: ConfirmDialog,
  args: { open: true, title: "Delete this project?", confirmLabel: "Delete", onCancel: fn(), onConfirm: fn() },
  parameters: about({
    purpose: "Asks once more before something that can't be undone.",
    surfaces: ["web"],
    covers: ["web/components/ui/ConfirmDialog.tsx#ConfirmDialog"],
    parts: { "web/components/ui/ModalDialog.tsx#ModalDialog": "web/components/ui/ConfirmDialog.tsx#ConfirmDialog" },
    keyboard: ["Escape cancels."],
    look: { overlay: true, height: 480 },
  }),
} satisfies Meta<typeof ConfirmDialog>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Asking: Story = {};
export const Failed: Story = { args: { error: "That didn't go through. Try again." } };
export const LongWords: Story = { name: "Long words", args: { title: LONG.title } };
```

- One file per component, or per tight family (all the icons). `stories/<section>/<name>.stories.tsx`; a React Native one is
  `<name>.native.stories.tsx`. One app per file: a page holds one app's styles.
- `about({...})` takes literals only: a script reads `covers` and `parts` without running them.
  - `covers`: component ids, `<app id>/<path>#<Name>`, as in `generated/components.json`. The first gives the props table.
  - `parts`: `{ "child id": "parent id" }`, for one only ever seen inside another that is covered.
  - `purpose`: one or two plain sentences. `keyboard` and `accessibility`: only what you tried yourself.
- **States.** Every one that looks different is a story: usual, hover, focus or pressed where they differ, disabled, loading,
  empty, failed, long words, many items, narrow. Light and dark are a switch in the toolbar, not stories.
- Real props go in `args`, so the controls work. Callbacks are `fn()`. For a state reached only by using it, press it in `play` with
  `userEvent` from `storybook/test`. Begin with a `findBy...`: `play` can start before the stage is drawn, and what is pressed then is lost.
- **Fixed ids and forms** get `look: { overlay: true }`, a frame of their own. The stories of a page share one document, so a label would
  find the field of another story.
- **A phone's browser** gets its own file, titled "<Section>/<app> on a phone/<Name>", when the component changes with the window: it opens at a
  phone's size. Listing two `surfaces` on one story only narrows the stage, and the app's media queries don't see that.
- A `name` in sentence case when it is more than one word. `parameters: { says: "..." }` for a story that needs a word of explanation.
- `look`: `overlay` with a `height` for anything drawn over the page; `width`; `bare` for no padding; `inside: "settings>pane"` when its styles
  expect parents; on a phone app `phone: "screen"` for a whole screen.
- What has nothing to show (a provider, a context, an entry file) goes in `stories/<section>/coverage-notes.json`:
  `{ "web/lib/Theme.tsx#ThemeProvider": { "status": "not visual", "reason": "Holds the theme; draws nothing." } }`. Use `"cannot render"`, with
  the true reason, only after trying.

## A flow

A story in `stories/flows/`, titled `End-to-end flows/<Job>`, over whole screens that are stories themselves:

```tsx
export const OnTheWeb = { name: "On the web", args: { walk: {
  at: "projects-web-app-projects-page--usual", surface: "web", width: 1200, height: 760,
  steps: [
    { title: "Open People", say: "Who can see this project.", press: "words:People", until: "[aria-current=page]" },
    { title: "Ask someone in", say: "Their address is enough.", type: ["input[type=email]", "sam@example.com"] },
    { title: "They accept", say: "It shows here at once.", press: "words:Invite", then: [{ after: 900, tell: (win) => win.sample.accept() }] },
  ],
} } };
```

`press` and `type` take `words:<what it says>` or CSS. `until` is what shows once the step has landed. `then` plays the other side
(a server, another person), through whatever setup put on the window. `go` opens another screen first.

## Words and data

Take this to be a public page. Invented people, addresses at example.com, numbers like (555) 010-0142. No real names, handles, keys,
ids, private addresses, or paths of this computer, in code comments either. Plain words, and the product's own names for things.

## Building and looking

```
node scripts/build.mjs dist/<you> --stories "billing/**/*.stories.tsx"          # your folder only, a few seconds
node scripts/check-stories.mjs dist/<you> --shots shots/<you> --sheet           # opens each, light and dark, and prints contact sheets
node scripts/check-stories.mjs dist/<you> --match <id> --axe                    # accessibility
node scripts/compare.mjs <story id> "<selector>" <page in the running app> "<selector>"   # measured against the real one
node scripts/coverage.mjs --only=components/billing                             # what still has no standing
```

The check fails on page errors, console errors, missing files and blank frames. Then look at the contact sheets and compare
with the app. A story that passes and looks wrong is not done.
