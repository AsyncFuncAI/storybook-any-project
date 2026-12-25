// No native module is here: every caller has its own answer for a build without one.
/// One the app needs is answered from setup/<app>.tsx: globalThis.__LIB_NATIVE__ = { TheirModule: { ... } }.
export const requireOptionalNativeModule = (name: string) => (globalThis as { __LIB_NATIVE__?: Record<string, any> }).__LIB_NATIVE__?.[name] ?? null;
export const requireNativeModule = (name: string) => requireOptionalNativeModule(name) ?? {};
export const requireNativeView = () => () => null;
export class EventEmitter { addListener() { return { remove() {} }; } }
export const registerRootComponent = () => {};
