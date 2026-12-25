import { useEffect, useState, type ReactNode } from "react";
import { useTheme } from "../../lib/frames";

export const Sheet = ({ children, wide }: { children: ReactNode; wide?: boolean }) => <div className="lib-page fnd" style={{ maxWidth: wide ? 1240 : 1000 }}>{children}</div>;
export const Group = ({ title, says, children }: { title: string; says?: string; children: ReactNode }) => <section><h2>{title}</h2>{says ? <p>{says}</p> : null}{children}</section>;

/// What each token comes to in the look on screen, read from the app's own stylesheets.
export function useTokens(names: string[]): Record<string, string> {
  const theme = useTheme();
  const [got, set] = useState<Record<string, string>>({});
  useEffect(() => {
    const read = () => { const s = getComputedStyle(document.documentElement); set(Object.fromEntries(names.map((n) => [n, s.getPropertyValue(n).trim()]))); };
    const t = setTimeout(read, 60);
    return () => clearTimeout(t);
  }, [theme, names]);
  return got;
}
export const Swatches = ({ list }: { list: [name: string, value: string, use?: string][] }) => (
  <div className="fnd-swatches">
    {list.map(([name, value, use]) => <div key={name}><i style={{ background: value }} /><b>{name}</b><code>{value.replace(/\s+/g, " ")}</code>{use ? <span>{use}</span> : null}</div>)}
  </div>
);
export const uses = (n: number) => (n === 1 ? "once" : `${n} times`);
export const Bars = ({ list, unit = "px", draw }: { list: { value: number; uses: number }[]; unit?: string; draw: (v: number) => ReactNode }) => (
  <div className="lib-table-wrap"><table className="lib-table fnd-bars"><thead><tr><th>Size</th><th>Looks like</th><th>Used</th></tr></thead><tbody>{list.map((l) => <tr key={l.value}><td><code>{l.value >= 999 ? "Fully round" : `${l.value}${unit}`}</code></td><td>{draw(l.value)}</td><td>{uses(l.uses)}</td></tr>)}</tbody></table></div>
);
/// One thing moving, over and over, by a duration and a curve.
export function Moves({ ms, curve }: { ms: number; curve: string }) {
  const [on, set] = useState(false);
  useEffect(() => { const t = setInterval(() => set((v) => !v), 1600); return () => clearInterval(t); }, []);
  return <span className="fnd-track"><i style={{ transform: on ? "translateX(180px)" : "none", transition: `transform ${ms}ms ${curve}` }} /></span>;
}
export const Curve = ({ curve }: { curve: string }) => {
  const [a, b, c, d] = (curve.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  return <svg viewBox="-4 -24 108 148" width="70" height="96" aria-hidden="true"><path d="M0 100V0M0 100h100" stroke="var(--lib-line)" strokeWidth="2" fill="none" /><path d={`M0 100C${a * 100} ${100 - b * 100} ${c * 100} ${100 - d * 100} 100 0`} stroke="var(--lib-blue)" strokeWidth="4" fill="none" /></svg>;
};
