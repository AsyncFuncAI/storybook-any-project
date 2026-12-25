import { addons } from "storybook/manager-api";
import { GLOBALS_UPDATED, SET_GLOBALS } from "storybook/internal/core-events";
import { create } from "storybook/theming/create";
import library from "../generated/library.json";
const named = `${library.name} component library`;

const common = { brandTitle: named, brandUrl: "./", brandTarget: "_self" as const, fontBase: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', fontCode: 'ui-monospace, "SF Mono", Menlo, monospace', appBorderRadius: 14, inputBorderRadius: 10 };
const light = create({ ...common, base: "light", colorPrimary: library.accent, colorSecondary: library.accent, appBg: "#F4F4F2", appContentBg: "#FAFAFA", appPreviewBg: "#FAFAFA", appBorderColor: "#E7E7E7", textColor: "#171715", textMutedColor: "#666660", barBg: "#FAFAFA", barTextColor: "#666660", barSelectedColor: library.accent, barHoverColor: library.accent, inputBg: "#FFFFFF", inputBorder: "#E7E7E7", inputTextColor: "#171715", buttonBg: "#F0F0ED", buttonBorder: "#E7E7E7" });
const dark = create({ ...common, base: "dark", colorPrimary: library.accentDark, colorSecondary: library.accent, appBg: "#101010", appContentBg: "#000000", appPreviewBg: "#000000", appBorderColor: "#333333", textColor: "#F1EDE2", textMutedColor: "#B8B8B8", barBg: "#000000", barTextColor: "#B8B8B8", barSelectedColor: library.accentDark, barHoverColor: library.accentDark, inputBg: "#161616", inputBorder: "#333333", inputTextColor: "#F1EDE2", buttonBg: "#202020", buttonBorder: "#333333" });

// The tab says whose library it is.
new MutationObserver(() => { const t = document.title.replace(/\s*[⋅·]?\s*Storybook\s*$/, ` · ${named}`); if (t !== document.title) document.title = t; }).observe(document.head, { childList: true, subtree: true, characterData: true });
const show = (theme?: string) => addons.setConfig({ theme: theme === "dark" ? dark : light, panelPosition: "bottom", sidebar: { showRoots: true, collapsedRoots: [] },
  // Pages with no props to play with have no use for the panel under them.
  layoutCustomisations: { showPanel: (state: { storyId?: string }, usual: boolean) => (/^(overview|foundations|end-to-end)/.test(state.storyId ?? "") ? false : usual) } } as never);
show(new URLSearchParams(location.search).get("globals")?.includes("theme:dark") ? "dark" : "light");
addons.register("library/theme", (api) => {
  const heard = ({ globals }: { globals: Record<string, string> }) => show(globals.theme);
  api.getChannel()?.on(GLOBALS_UPDATED, heard);
  api.getChannel()?.on(SET_GLOBALS, heard);
});
