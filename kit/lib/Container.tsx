// Light and dark for the page itself: the toolbar's choice, or the address's, before anything draws.
import { DocsContainer, type DocsContainerProps } from "@storybook/addon-docs/blocks";
import { useEffect, useState, type PropsWithChildren } from "react";
import { addons } from "storybook/preview-api";
import { create } from "storybook/theming";
import { GLOBALS_UPDATED } from "storybook/internal/core-events";
import library from "../generated/library.json";

type Look = { theme?: string; look?: string; surface?: string };
const from = (words: string | null): Look => Object.fromEntries((words ?? "").split(";").map((p) => p.split(":")).filter((p) => p.length === 2));
let now: Look = { theme: "light", ...from(new URLSearchParams(location.search).get("globals")) };
const wear = () => { (globalThis as { __LIB_LOOK__?: string }).__LIB_LOOK__ = Object.entries(now).filter(([k]) => /^(theme|look|surface)$/.test(k)).map(([k, v]) => `${k}:${v}`).join(";"); document.documentElement.dataset.libTheme = now.theme === "dark" ? "dark" : "light"; };
wear();
const heard = new Set<() => void>();
export function followLook() {
  addons.getChannel().on(GLOBALS_UPDATED, ({ globals }: { globals: Look }) => {
    const was = (globalThis as { __LIB_LOOK__?: string }).__LIB_LOOK__;
    now = { ...now, ...globals };
    wear();
    if (was === (globalThis as { __LIB_LOOK__?: string }).__LIB_LOOK__) return;
    heard.forEach((f) => f());
    if (new URLSearchParams(location.search).get("viewMode") === "docs") document.querySelectorAll<HTMLIFrameElement>(".lib-shown iframe[src*='iframe.html']").forEach((f) => { f.src = f.getAttribute("src")!; });
  });
}
const face = { fontBase: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', fontCode: 'ui-monospace, "SF Mono", Menlo, monospace', appBorderRadius: 14 };
const light = create({ base: "light", ...face, appContentBg: "#FAFAFA", appPreviewBg: "#FAFAFA", appBorderColor: "#E7E7E7", textColor: "#171715", textMutedColor: "#666660", barBg: "#FAFAFA", inputBg: "#FFFFFF", inputTextColor: "#171715", colorSecondary: library.accent });
const dark = create({ base: "dark", ...face, appContentBg: "#000000", appPreviewBg: "#000000", appBorderColor: "#333333", textColor: "#F1EDE2", textMutedColor: "#B8B8B8", barBg: "#000000", inputBg: "#161616", inputTextColor: "#F1EDE2", colorSecondary: library.accentDark });

export function Container({ children, ...props }: PropsWithChildren<DocsContainerProps>) {
  const [, draw] = useState(0);
  useEffect(() => { const f = () => draw((n) => n + 1); heard.add(f); return () => void heard.delete(f); }, []);
  return <DocsContainer {...props} theme={now.theme === "dark" ? dark : light}>{children}</DocsContainer>;
}
