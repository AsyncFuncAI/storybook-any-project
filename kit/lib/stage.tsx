// The plain stages: a web app's, and a phone with a React Native app in it. An app wraps them with its own providers.
import type { ReactNode } from "react";
import { SURFACES, type Look } from "./about";
import { Fit } from "./Fit";
import type { StageProps } from "./setup";

const inside = (path?: string) => (path ?? "").split(">").map((s) => s.trim()).filter(Boolean);
export type Dark = "class" | "data-theme" | "media" | "none";
/// Tells the app's own styles which look is on, the way the app itself does.
export function setDark(how: Dark, theme: "light" | "dark") {
  const root = document.documentElement;
  if (how === "class") { root.classList.toggle("dark", theme === "dark"); root.classList.toggle("light", theme === "light"); }
  if (how === "data-theme") root.dataset.theme = theme;
  root.style.colorScheme = how === "none" ? "light" : theme;
}
export function WebStage({ children, look, surface }: StageProps) {
  const width = look.width ?? SURFACES[surface]?.width;
  return (
    <div className="lib-stage" data-bare={look.bare || undefined} style={{ maxWidth: width ?? 760, height: look.height, ...(look.height ? { display: "flex", flexDirection: "column" } : {}) }}>
      {inside(look.inside).reduceRight<ReactNode>((kids, name) => <div className={`${name} lib-inside`}>{kids}</div>, children)}
    </div>
  );
}
export const PHONE = { width: 402, height: 874 };
/// The bezel, the status bar and the Home bar are the library's drawing; what is inside is the app's.
export function PhoneFrame({ children, look, theme }: { children: ReactNode; look: Look; theme: string }) {
  const piece = look.phone !== "screen";
  if (look.phone === "none") return <>{children}</>;
  return (
    <div className="iphone-stage" data-dark={theme === "dark" || undefined}>
      <Fit width={PHONE.width + 24}>
        <div className="iphone" data-theme-of={theme} data-piece={piece || undefined}>
          <div className="iphone-screen" data-phone-root="" style={{ width: PHONE.width, height: look.height ?? (piece ? undefined : PHONE.height), minHeight: piece ? 150 : undefined }}>
            <div className="iphone-bar" aria-hidden="true"><b>9:41</b><i /><span /></div>
            <div className="iphone-app" data-piece={piece || undefined} data-bare={look.bare || undefined}>{children}</div>
            <div id="phone-says" className="phone-says" aria-live="polite" />
            {piece ? null : <div className="iphone-home" aria-hidden="true" />}
          </div>
        </div>
      </Fit>
    </div>
  );
}
