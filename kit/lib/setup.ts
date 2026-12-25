// What setup/<app>.tsx gives the library: how that app is made ready, and the stage its components stand on.
import type { ComponentType, ReactNode } from "react";
import type { Look, Surface } from "./about";
export type StageProps = { children: ReactNode; look: Look; surface: Surface; theme: "light" | "dark" };
export type Setup = {
  /// Once, before the app's first story draws: its style sheets, a sample account, whatever its components expect to be there.
  load?: () => Promise<void> | void;
  Stage: ComponentType<StageProps>;
};
