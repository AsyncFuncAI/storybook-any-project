import type { StorybookConfig } from "@storybook/react-vite";
import { mergeConfig } from "vite";
import config from "../library.config.mjs";
import { pack } from "./pack.ts";
import { resolve } from "node:path";
import { appSource, LIB, shared } from "./source.ts";

const SECTIONS = ["Overview", "Foundations", ...Object.keys(config.sections), "End-to-end flows"];
const at = (list: string[], word: string) => (list.indexOf(word) + 1 || 99);
const inOrder = (a: { title: string }, b: { title: string }) => {
  if (a.title === b.title) return 0;
  const [x, y] = [a.title.split("/"), b.title.split("/")];
  return at(SECTIONS, x[0]) - at(SECTIONS, y[0]) || at(["Start here", "Coverage"], x[1]) - at(["Start here", "Coverage"], y[1]) || a.title.localeCompare(b.title);
};
const main: StorybookConfig = {
  ...({ storySorts: () => [inOrder] } as object),
  stories: process.env.STORIES ? process.env.STORIES.split(";").map((s) => `../stories/${s}`) : ["../stories/**/*.stories.tsx"],
  // No story sources in the page.
  addons: [{ name: "@storybook/addon-docs", options: { csfPluginOptions: null } }, "@storybook/addon-a11y"],
  framework: { name: "@storybook/react-vite", options: {} },
  staticDirs: ["../public", ...(config.apps as { dir: string; public?: (string | { from: string; to: string })[] }[]).flatMap((a) => (a.public ?? []).map((d) => typeof d === "string" ? resolve(LIB, a.dir, d) : { from: resolve(LIB, a.dir, d.from), to: d.to }))],
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // Props tables come from scripts/extract.mjs.
  typescript: { reactDocgen: false },
  features: { sidebarOnboardingChecklist: false, componentsManifest: false, experimentalComponentsManifest: false } as never,
  viteFinal: (base) => mergeConfig(base, { ...shared(), plugins: [appSource(), pack()] }),
};
export default main;
