// A walk-through of a whole job in the running app. Each step can be done for you (Next) or by you, in the app itself: the
// thing to press is ringed, and pressing it moves the walk on. The other side of the job (a server, another person) is
// played by the step (`then`), which tells the app through what its setup put on the window.
import { useCallback, useEffect, useReducer, useRef } from "react";
import { Framed, useTheme } from "./frames";
import { find, press, type } from "./walk-dom";

export type Step = {
  title: string;
  say: string;
  /// What to press ("words:Allow once", or CSS; lib/walk-dom.js).
  press?: string;
  /// Where to write, and what.
  type?: [target: string, words: string];
  /// What shows once the step has landed.
  until?: string;
  /// What the app hears after the press, and how long after (ms). `win` is the app's own window.
  then?: { after: number; tell: (win: any) => void }[];
  /// Before the press: what the sample data answers from now on.
  set?: (win: any) => void;
  /// Opens another whole-screen story first (a cut in the story).
  go?: string;
};
/// `at`: the id of the whole-screen story it starts in. width and height: the window it is seen in.
export type Walk = { at: string; surface?: string; width?: number; height?: number; steps: Step[] };

type State = { status: "loading" | "ready" | "doing" | "stuck" | "done"; step: number; run: number; at: string };
type Event = { type: "opened" } | { type: "do" } | { type: "landed"; go?: string; more: boolean } | { type: "lost" } | { type: "again"; at: string };
export function walkStep(s: State, e: Event): State {
  if (e.type === "again") return { status: "loading", step: 0, run: s.run + 1, at: e.at };
  if (e.type === "opened") return s.status === "loading" ? { ...s, status: "ready" } : s;
  if (e.type === "do") return s.status === "ready" ? { ...s, status: "doing" } : s;
  if (s.status !== "doing") return s;
  if (e.type === "lost") return { ...s, status: "stuck" };
  if (!e.more) return { ...s, status: "done", step: s.step + 1 };
  return { ...s, step: s.step + 1, status: e.go ? "loading" : "ready", at: e.go ?? s.at };
}
const until = async (check: () => unknown, ms: number) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 120))) if (check()) return true; return false; };

export function Flow({ walk }: { walk: Walk }) {
  const theme = useTheme();
  const [s, send] = useReducer(walkStep, { status: "loading", step: 0, run: 0, at: walk.at });
  const frame = useRef<HTMLIFrameElement>(null);
  const page = () => frame.current?.contentDocument ?? null;
  const step = walk.steps[s.step] as Step | undefined;
  const target = step?.type?.[0] ?? step?.press;

  // The look changed: the app opens afresh, so the walk does too.
  const look = useRef(theme);
  useEffect(() => { if (look.current !== theme) { look.current = theme; send({ type: "again", at: walk.at }); } }, [theme]);

  // Opened once its first thing to press is there.
  useEffect(() => {
    if (s.status !== "loading") return;
    let live = true;
    void until(() => !live || (page()?.readyState === "complete" && (target ? find(page(), target) : page()?.body?.dataset.shown)), 25_000).then((ok) => live && (ok ? send({ type: "opened" }) : (send({ type: "opened" }), send({ type: "do" }), send({ type: "lost" }))));
    return () => void (live = false);
  }, [s.status, s.run, s.step]);

  // The ring round what to press, and the press itself when it's the visitor's.
  const doing = useRef(false);
  const go = useCallback(async (mine: boolean) => {
    if (doing.current || !step) return;
    doing.current = true;
    send({ type: "do" });
    const doc = page(), win = frame.current?.contentWindow;
    let ok = true;
    if (win) step.set?.(win);
    if (step.type && !mine) { const at = find(doc, step.type[0]); if (at) type(at, step.type[1]); else ok = false; await new Promise((r) => setTimeout(r, 350)); }
    if (ok && step.press && !mine) { ok = await until(() => find(page(), step.press!), 4_000); const at = find(page(), step.press); if (at) press(at); }
    // Written by hand and Return didn't send it (a phone's Return makes a new line; a form has its own button): the button is pressed.
    if (mine && step.type && step.press) { await new Promise((r) => setTimeout(r, 400)); const at = find(page(), step.type[0]) as HTMLInputElement | null, b = find(page(), step.press); if (at?.value?.trim() && b) press(b); }
    if (ok) for (const t of step.then ?? []) { await new Promise((r) => setTimeout(r, t.after)); t.tell(win); }
    // The visitor's own words may not be the ones this step looks for: what they did counts as done.
    if (ok && step.until) ok = (await until(() => find(page(), step.until!), mine ? 3_500 : 9_000)) || mine;
    doing.current = false;
    const next = walk.steps[s.step + 1];
    send(ok ? { type: "landed", more: !!next, go: next?.go } : { type: "lost" });
  }, [step, s.step]);
  useEffect(() => {
    if (s.status !== "ready" || !target) return;
    let ringed: HTMLElement | null = null;
    // Done by hand: the ringed thing is pressed; or, where there is something to write, it is written and sent (Enter, the
    // step's own button, or leaving the field when the step ends there).
    // Once a step: Return in a field is a key and a change both.
    let told = false;
    const heard = () => { if (told) return; told = true; void go(true); };
    let sender: HTMLElement | null = null;
    const wrote = () => !!(ringed as HTMLInputElement | null)?.value?.trim();
    const sent = (e: KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey && wrote()) setTimeout(heard, 0); };
    const left = () => { if (!step?.press && wrote()) heard(); };
    const clear = () => {
      ringed?.removeAttribute("data-walk");
      ringed?.removeEventListener("click", heard);
      ringed?.removeEventListener("keydown", sent);
      ringed?.removeEventListener("change", left);
      sender?.removeEventListener("click", heard);
      ringed = sender = null;
    };
    const ring = () => {
      const doc = page();
      if (!doc) return;
      if (!doc.getElementById("walk-ring")) { const css = doc.createElement("style"); css.id = "walk-ring"; css.textContent = "[data-walk]{outline:3px solid #55ADEA!important;outline-offset:3px!important;border-radius:14px}"; doc.head?.append(css); }
      const at = find(doc, target);
      if (step?.type && step.press && wrote()) { const b = find(doc, step.press); if (b !== sender) { sender?.removeEventListener("click", heard); sender = b; b?.addEventListener("click", heard); } }
      if (at === ringed) return;
      clear();
      ringed = at;
      at?.setAttribute("data-walk", "");
      if (!step?.type) at?.addEventListener("click", heard);
      else { at?.addEventListener("keydown", sent); at?.addEventListener("change", left); }
    };
    ring();
    const timer = setInterval(ring, 300);
    return () => { clearInterval(timer); clear(); };
  }, [s.status, s.step, target, go]);

  return (
    <div className="flow" data-status={s.status} data-step={s.step}>
      <aside className="flow-side">
        <ol>{walk.steps.map((one, i) => <li key={one.title} style={{ counterSet: `s ${i + 1}` }} aria-current={i === s.step ? "step" : undefined} data-past={i < s.step || undefined}><b>{one.title}</b>{i === s.step ? <p>{one.say}</p> : null}</li>)}</ol>
        <p className="flow-says" role="status">{s.status === "loading" ? "Opening the app" : s.status === "done" ? "That's the whole job. The app is still yours to press." : s.status === "stuck" ? "That didn't land. Start again to go on." : ""}</p>
        <div className="flow-buttons">
          {s.status === "done" || s.status === "stuck" ? null : <button type="button" className="flow-next" disabled={s.status !== "ready"} onClick={() => void go(false)}>{s.status === "doing" ? "Doing it" : "Next"}</button>}
          <button type="button" className="flow-again" onClick={() => { doing.current = false; send({ type: "again", at: walk.at }); }}>Start again</button>
        </div>
        {s.status === "done" || s.status === "stuck" ? null : <p className="flow-hint">{step?.type ? "Next writes it for you. Or write your own in the ringed field and press Return." : "Next does the step for you. Or press the ringed control yourself."}</p>}
      </aside>
      <div className="flow-app" key={`${s.run}-${s.at}`}>
        <Framed inside={frame} story={s.at} surface={walk.surface} width={walk.width} height={walk.height} />
      </div>
    </div>
  );
}
