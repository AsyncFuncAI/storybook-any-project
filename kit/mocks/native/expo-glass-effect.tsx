// Liquid Glass is iOS's own material: a browser can't draw it. The app asks isGlassEffectAPIAvailable() and has a
// plain look for a phone without it, so the library says no and shows that one. The real glass is on the captures.
import type { ReactNode } from "react";
import { View } from "react-native-web";
export const isGlassEffectAPIAvailable = () => false;
export const isLiquidGlassAvailable = () => false;
export const GlassView = View as unknown as (p: { children?: ReactNode }) => ReactNode;
export const GlassContainer = GlassView;
