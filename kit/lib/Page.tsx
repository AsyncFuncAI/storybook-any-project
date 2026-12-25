// A component's page: what it is for, where it lives, how it behaves, every state, its props and its tokens.
import { Controls, Primary, Story, useOf, DocsContext } from "@storybook/addon-docs/blocks";
import { useContext, useEffect } from "react";
import { SURFACES, type About, type Look } from "./about";
import components from "../generated/components.json";
import reached from "../generated/keys.json";

type Prop = { name: string; type: string; required: boolean; default?: string };
const known = components as unknown as Record<string, { name: string; file: string; props: Prop[]; also?: string[]; tokens: string[] }>;
const idOf = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function Props({ of, notes = {} }: { of: string; notes?: Record<string, string> }) {
  const c = known[of];
  if (!c) return null;
  return (
    <>
      {c.props.length ? (
        <div className="lib-table-wrap"><table className="lib-table">
          <thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>About it</th></tr></thead>
          <tbody>{c.props.map((p) => <tr key={p.name}><td><code>{p.name}</code>{p.required ? "" : " (optional)"}</td><td><code>{p.type}</code></td><td>{p.default ? <code>{p.default}</code> : "None"}</td><td>{notes[p.name] ?? ""}</td></tr>)}</tbody>
        </table></div>
      ) : <p>{c.also?.length ? "Its props are its base's own." : "Takes no props."}</p>}
      {c.also?.length ? <p>Also takes {c.also.map((a, i) => <span key={a}>{i ? ", " : ""}<code>{a}</code></span>)}.</p> : null}
    </>
  );
}
const Says = ({ title, lines }: { title: string; lines?: string[] }) => (lines?.length ? <><h2>{title}</h2><ul>{lines.map((l) => <li key={l}>{l}</li>)}</ul></> : null);

export function Page() {
  // Examples that press themselves open would pull the page down to them as it loads: it stays at its top until the reader moves.
  useEffect(() => {
    if (location.hash) return;
    scrollTo(0, 0);
    let theirs = false;
    const moved = () => void (theirs = true), hold = () => { if (!theirs) scrollTo(0, 0); };
    const own = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    own.forEach((e) => addEventListener(e, moved, { passive: true, once: true, capture: true }));
    addEventListener("scroll", hold);
    const done = () => { removeEventListener("scroll", hold); own.forEach((e) => removeEventListener(e, moved, true)); };
    const t = setTimeout(done, 6000);
    return () => { clearTimeout(t); done(); };
  }, []);
  const { story } = useOf("story", ["story"]);
  const docs = useContext(DocsContext);
  const about = story.parameters.about as About | undefined;
  const look = (story.parameters.look ?? {}) as Look;
  const stories = docs.componentStories().filter((s) => !s.tags.includes("!autodocs") || s.tags.includes("autodocs"));
  const [first, ...rest] = stories;
  const tokens = [...new Set((about?.covers ?? []).flatMap((c) => known[c]?.tokens ?? []))].sort();
  // Components with the same props share one table; one with none has none, unless it is all there is.
  const covers = (about?.covers ?? []).filter((c) => known[c]);
  const shape = (c: string) => JSON.stringify([known[c].props.map((p) => [p.name, p.type]), known[c].also]);
  const alike = (c: string) => covers.filter((o) => shape(o) === shape(c));
  const tables = covers.filter((c, i) => (known[c].props.length || known[c].also?.length || covers.length === 1) && covers.findIndex((o) => shape(o) === shape(c)) === i);
  // Controls only where the first example is the component itself, not a frame round a whole app.
  const own = known[covers[0]]?.props.map((p) => p.name) ?? [];
  const playable = Object.keys(story.initialArgs ?? {}).some((a) => own.includes(a));
  // Measured on the built page by scripts/measure-keys.mjs.
  const keys = first && !about?.surfaces.includes("captured") ? (reached as Record<string, string[]>)[first.id] : undefined;
  const words = (s: { parameters: Record<string, any> }) => s.parameters.says as string | undefined;
  return (
    <div className="lib-page" data-phone-browser={about?.surfaces.every((x) => SURFACES[x]?.width && SURFACES[x].width! <= 480) || undefined}>
      <h1>{story.title.split("/").pop()}</h1>
      {about ? <div className="lib-badges">{about.surfaces.map((s) => <span key={s}>{SURFACES[s].says}</span>)}</div> : null}
      {about ? <p className="lede">{about.purpose}</p> : null}
      {about?.covers.length ? <p>Source: {about.covers.map((c, i) => <span key={c}>{i ? ", " : ""}<code>{known[c]?.file ?? c.split("#")[0]}</code> {known[c]?.name}</span>)}</p> : null}
      {about?.notes?.map((n) => <p key={n}>{n}</p>)}
      <h2>{first?.name}</h2>
      {words(first) ? <p>{words(first)}</p> : null}
      <div className="lib-shown"><Primary /></div>
      {playable ? <><h2>Try its props</h2><Controls /></> : null}
      {rest.length ? <h2>Every state</h2> : null}
      {rest.map((s) => <section key={s.id}><h3>{s.name}</h3>{words(s) ? <p>{words(s)}</p> : null}<div className="lib-shown"><Story of={s.moduleExport} height={look.overlay ? `${(look.height ?? 620) + (SURFACES[about?.surfaces[0] ?? ""]?.width ? 130 : 40)}px` : undefined} /></div></section>)}
      <Says title="Keyboard" lines={about?.keyboard} />
      {keys ? <>{about?.keyboard?.length ? null : <h2>Keyboard</h2>}<p>{keys.length ? "Pressing Tab in the first example reaches, in order: " : "Nothing in the first example takes the keyboard: Tab passes it by."}{keys.map((k, i) => <span key={i}>{i ? ", " : ""}<code>{k}</code></span>)}{keys.length ? "." : ""}</p></> : null}
      <Says title="Accessibility" lines={about?.accessibility} />
      {tables.map((c) => known[c] && <section key={c}><h2>{alike(c).length > 1 ? `${alike(c).map((o) => known[o].name).slice(0, 4).join(", ")}${alike(c).length > 4 ? ` and ${alike(c).length - 4} more` : ""}: props` : tables.length > 1 ? `${known[c].name}: props` : "Props"}</h2><Props of={c} notes={about.props} /></section>)}
      {about?.covers.length && !tokens.length ? <><h2>Tokens it uses</h2><p>None of its own. What it is made of brings its own.</p></> : null}
      {tokens.length ? <><h2>Tokens it uses</h2><div className="lib-tokens">{tokens.map((t) => <code key={t}>{t}</code>)}</div></> : null}
      {about?.related?.length ? <><h2>Related</h2><ul>{about.related.map((r) => <li key={r}><a data-library-link href={`./?path=/docs/${idOf(r)}--docs`} target="_top">{r.split("/").join(", ")}</a></li>)}</ul></> : null}
    </div>
  );
}
