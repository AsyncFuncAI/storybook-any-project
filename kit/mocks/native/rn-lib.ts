// React Native for the native libraries' own web builds: React Native for Web, and the few names it leaves out.
import { createElement, forwardRef, type ComponentType } from "react";
import * as RNW from "react-native-web";
export * from "react-native-web";
/// On a phone `pointerEvents="none"` covers everything inside too; in CSS a child can turn it back on (lib/phone.css).
export const View = forwardRef<unknown, Record<string, any>>(function View(p, ref) {
  return createElement(RNW.View as unknown as ComponentType<Record<string, any>>, { ...p, ref, dataSet: p.pointerEvents === "none" ? { ...p.dataSet, untouched: "" } : p.dataSet });
});
export const Touchable = { Mixin: { componentDidMount() {}, componentWillUnmount() {}, touchableGetInitialState: () => ({}) } };
export const TurboModuleRegistry = { get: () => null, getEnforcing: () => ({}) };
export const ReactNativeViewAttributes = {};
export const DrawerLayoutAndroid = () => null;
export const ToastAndroid = { show() {} };
