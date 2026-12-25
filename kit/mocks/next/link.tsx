// next/link: moves the stand-in for the address (navigation.ts), never the page.
import { forwardRef } from "react";
import { go } from "./navigation";
type Any = Record<string, any>;
const href = (h: unknown) => (typeof h === "string" ? h : String((h as Any)?.pathname ?? "#"));
const Link = forwardRef<HTMLAnchorElement, Any>(function Link({ href: to, as: _as, replace: _r, scroll: _s, shallow: _sh, passHref: _p, prefetch: _pf, legacyBehavior: _l, locale: _lo, onNavigate: _n, onClick, ...p }, ref) {
  return <a {...p} ref={ref} href={href(to)} onClick={(e) => { onClick?.(e); if (!e.defaultPrevented) { e.preventDefault(); if (!/^https?:/.test(href(to))) go(to); } }} />;
});
export default Link;
export const useLinkStatus = () => ({ pending: false });
