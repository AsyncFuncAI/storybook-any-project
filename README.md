# storybook-any-project

An agent skill that turns a React, Next.js, Tauri/Electron or React Native/Expo project into a complete component library
(a Storybook), drawn from the project's own source with made-up data. Works for part of an app too. For Vue, Svelte and others it
only gives guidance.

## Install

Clone it into your agent's skills folder:

```
git clone https://github.com/AsyncFuncAI/storybook-any-project.git ~/.claude/skills/storybook-any-project
```

Then say "storybook this project" and name the folder.

## What is in it

| Path | What it is |
|---|---|
| `SKILL.md` | The steps the agent follows |
| `references/` | Setup by kind of project, and briefs for handing work out |
| `scripts/start.mjs` | Reads a project and writes its `storybook/` folder |
| `kit/` | What it copies there: the stage, stand-ins, build and checks |

Needs Node 22 or later, Chrome, and about 1 GB free while it builds.

## License

MIT. See [LICENSE](LICENSE).
