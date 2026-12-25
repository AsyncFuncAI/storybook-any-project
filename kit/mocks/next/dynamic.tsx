// next/dynamic: React.lazy.
import { lazy, Suspense, type ComponentType } from "react";
type Any = Record<string, any>;
export default function dynamic(load: any, o: Any = {}) {
  const Made = lazy(async () => { const m = await (typeof load === "function" ? load() : load.loader()); return { default: (m?.default ?? m) as ComponentType<Any> }; });
  const Wait = o.loading as ComponentType<Any> | undefined;
  return (p: Any) => <Suspense fallback={Wait ? <Wait isLoading pastDelay /> : null}><Made {...p} /></Suspense>;
}
