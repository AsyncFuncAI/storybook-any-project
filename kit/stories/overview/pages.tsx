import { useState } from "react";
import coverage from "../../coverage.json";
import library from "../../generated/library.json";
import { SURFACES } from "../../lib/about";
import "../../lib/library.css";

type Row = { name: string; file: string; app: string; status: string; stories?: string[]; parent?: string; reason?: string };
type Tally = { all: number; covered: number; "part of": number; "not visual": number; "cannot render": number };
type Page = { title: string; stories: number; surfaces: string[] };
const summary = coverage.summary as unknown as { surfaces: Record<string, { pages: number; stories: number }>; apps: Record<string, Tally>; pages: number; stories: number };
const pages = coverage.pages as Page[];
const rows = Object.entries(coverage.components as Record<string, Row>);
const link = (title: string) => `./?path=/docs/${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}--docs`;

const SECTIONS: [string, string][] = [["Foundations", "Colour, type, spacing, corners, shadows and motion."], ...Object.entries(library.sections as Record<string, string>), ["End-to-end flows", "Whole jobs you can press your way through."]];
const some = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const Num = ({ n, children }: { n: number; children: string }) => <div><b>{n}</b><span>{children}</span></div>;

function Start() {
  return (
    <div className="lib-page over" lang="en">
      <header><div><h1>{library.name} component library</h1><p className="lede">{library.scope ? `${library.scope}, drawn from ${library.name}'s own source with made-up data. The rest of ${library.name} is not here.` : `Every part of ${library.name} a person sees, drawn from its own source with made-up data.`}</p></div></header>
      <div className="over-nums"><Num n={rows.length}>{library.scope ? "components in this part" : "components in the source"}</Num><Num n={Object.values(summary.apps).reduce((n, t) => n + t.covered, 0)}>shown on a page of their own</Num><Num n={summary.pages}>pages</Num><Num n={summary.stories}>states and walk-throughs</Num></div>
      <h2>How to read it</h2>
      <ul>
        <li>Each page opens with what the component is for, then every state it has, its props, the tokens it uses, and how it works with a keyboard and a screen reader.</li>
        <li>Try its props changes the first example as you type. Pressing things in any example works: the components are the real ones.</li>
        <li>{library.apps.some((a) => a.dark !== "none") ? "The toolbar switches light and dark, and where a component is shown when several places share it." : "The toolbar switches where a component is shown when several places share it."}</li>
        <li>Search finds pages by what they are called here. To find one by its name in the code, use <a data-library-link href="./?path=/story/overview-coverage--every-component" target="_top">Coverage</a>.</li>
        <li>Everything here is made up: the people, the words, the numbers. Nothing you press leaves this page.</li>
      </ul>
      <h2>The label says what you are looking at</h2>
      <div className="lib-table-wrap"><table className="lib-table"><thead><tr><th>Label</th><th>What it means</th><th>Pages</th><th>States</th></tr></thead><tbody>
        {Object.entries(SURFACES).filter(([id]) => summary.surfaces[id]?.pages).map(([id, s]) => <tr key={id}><td><b>{s.says}</b></td><td>{id === "captured" ? "A picture of the real app running with sample data, for what a browser can't draw." : library.apps.find((x) => x.id === s.app)?.kind === "native" ? "The app's own components, drawn in your browser. What the phone itself draws is left plain or marked as a stand-in." : "The app's own components and styles."}</td><td>{summary.surfaces[id].pages}</td><td>{summary.surfaces[id].stories}</td></tr>)}
      </tbody></table></div>
      <h2>Sections</h2>
      <div className="over-sections">{SECTIONS.map(([name, says]) => { const mine = pages.filter((p) => p.title.startsWith(`${name}/`)); return mine.length ? <a key={name} data-library-link href={link(mine[0].title)} target="_top"><b>{name}</b><span>{says}</span><small>{some(mine.length, "page")}, {some(mine.reduce((n, p) => n + p.stories, 0), "state")}</small></a> : null; })}</div>
      <h2>Coverage</h2>
      <p>A script reads {library.scope ? "the source of this part" : "the source"}, lists every component it exports and checks that each has a page here or a reason why not. The build stops if one is missing.</p>
      <Totals />
      <p><a data-library-link href="./?path=/story/overview-coverage--every-component" target="_top">See every component</a></p>
    </div>
  );
}
const Totals = () => (
  <div className="lib-table-wrap"><table className="lib-table"><thead><tr><th>App</th><th>Components</th><th>Covered</th><th>Seen inside another</th><th>Nothing to show</th><th>Can't be drawn</th></tr></thead><tbody>
    {Object.entries(summary.apps).map(([a, t]) => { return <tr key={a}><td><b>{a}</b></td><td>{t.all}</td><td>{t.covered}</td><td>{t["part of"]}</td><td>{t["not visual"]}</td><td>{t["cannot render"]}</td></tr>; })}
  </tbody></table></div>
);
function Every() {
  const [words, setWords] = useState(""), [app, setApp] = useState("All"), [status, setStatus] = useState("All");
  const shown = rows.filter(([, r]) => (app === "All" || r.app === app) && (status === "All" || r.status === status) && `${r.name} ${r.file} ${r.stories?.join(" ") ?? ""}`.toLowerCase().includes(words.toLowerCase()));
  return (
    <div className="lib-page over">
      <h1>Coverage</h1><Totals />
      <div className="over-find">
        <label>Find <input type="search" value={words} onChange={(e) => setWords(e.target.value)} placeholder="A name, a file or a page" /></label>
        <label>App <select value={app} onChange={(e) => setApp(e.target.value)}>{["All", ...Object.keys(summary.apps)].map((o) => <option key={o}>{o}</option>)}</select></label>
        <label>Status <select value={status} onChange={(e) => setStatus(e.target.value)}>{["All", "covered", "part of", "not visual", "cannot render"].map((o) => <option key={o}>{o}</option>)}</select></label>
        <span role="status">{shown.length} of {rows.length}</span>
      </div>
      {shown.length ? null : <p>Nothing matches. Try part of a name, like Card.</p>}
      <div className="lib-table-wrap" hidden={!shown.length}><table className="lib-table every"><thead><tr><th>Component</th><th>Source</th><th>Status</th><th>Where, or why not</th></tr></thead><tbody>
        {shown.map(([id, r]) => <tr key={id}><td><b>{r.name}</b></td><td><code>{r.file}</code></td><td>{r.status === "part of" ? `part of ${r.parent?.split("#")[1] ?? ""}` : r.status}</td><td>{r.reason ?? r.stories?.map((s, i) => <span key={s}>{i ? ", " : ""}<a data-library-link href={link(s)} target="_top">{s.split("/").pop()}</a></span>)}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
export { Every, Start };
