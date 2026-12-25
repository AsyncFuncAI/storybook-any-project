// The iPhone's safe area, as numbers: the Dynamic Island's strip and the Home bar's.
import { createContext, useContext, type ReactNode } from "react";
import { View } from "react-native-web";
import { INSETS, metrics } from "./frame";
export type EdgeInsets = typeof INSETS;
export const SafeAreaInsetsContext = createContext<EdgeInsets | null>(INSETS);
export const SafeAreaFrameContext = createContext<object | null>(null);
export const useSafeAreaInsets = (): EdgeInsets => useContext(SafeAreaInsetsContext) ?? INSETS;
export const useSafeAreaFrame = () => ({ x: 0, y: 0, ...metrics() });
export const initialWindowMetrics = { insets: INSETS, frame: { x: 0, y: 0, width: 402, height: 874 } };
export const SafeAreaProvider = ({ children }: { children?: ReactNode }) => <SafeAreaInsetsContext.Provider value={INSETS}>{children}</SafeAreaInsetsContext.Provider>;
export function SafeAreaView({ edges = ["top", "bottom"], style, children, ...rest }: Record<string, unknown> & { edges?: string[]; children?: ReactNode }) {
  const V = View as unknown as React.ComponentType<Record<string, unknown>>;
  return <V {...rest} style={[style, { paddingTop: edges.includes("top") ? INSETS.top : 0, paddingBottom: edges.includes("bottom") ? INSETS.bottom : 0 }]}>{children}</V>;
}
