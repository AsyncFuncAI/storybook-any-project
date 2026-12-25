// Finding, pressing and typing inside a running app's page: what a walk-through does for someone, and what its test does.
// A target is CSS ("button.send") or words: "words:Allow once" is the front-most pressable thing whose name says it,
// "exact:Send" says only that, "said:On it" is any text on the page.
const PRESS = "button, a[href], [role=button], [role=tab], [role=switch], [role=checkbox], [role=radio], [role=menuitem], [role=option], [role=link], summary, label, input[type=submit], [tabindex='0']";
const shown = (el) => { if (!el.isConnected) return false; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const s = el.ownerDocument.defaultView.getComputedStyle(el); return s.visibility !== "hidden" && s.pointerEvents !== "none" && !el.closest("[inert]"); };
const nameOf = (el) => (el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || "").replace(/\s+/g, " ").trim();
export function find(doc, target) {
  if (!doc?.body) return null;
  const [, how, words] = /^(words|exact|said):([\s\S]+)$/.exec(target) ?? [];
  if (!how) { const all = [...doc.querySelectorAll(target)]; return all.filter(shown).at(-1) ?? all.filter((e) => /^(INPUT|TEXTAREA)$/.test(e.tagName)).at(-1) ?? null; }
  const want = words.toLowerCase();
  if (how === "said") return doc.body.innerText.toLowerCase().includes(want) ? doc.body : null;
  const all = [...doc.querySelectorAll(PRESS)].filter(shown);
  const hit = all.filter((el) => { const n = nameOf(el).toLowerCase(); return how === "exact" ? n === want : n.includes(want); });
  // The smallest one: a row holds its buttons, and the button is what was meant. Of equals, the newest.
  const size = (el) => { const r = el.getBoundingClientRect(); return r.width * r.height; };
  return hit.sort((a, b) => nameOf(a).length - nameOf(b).length || size(a) - size(b)).filter((el, _, l) => nameOf(el).length === nameOf(l[0]).length).at(-1) ?? null;
}
export function press(el) {
  const w = el.ownerDocument.defaultView, r = el.getBoundingClientRect();
  const at = { bubbles: true, cancelable: true, composed: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0, view: w };
  el.scrollIntoView?.({ block: "nearest" });
  el.dispatchEvent(new w.PointerEvent("pointerdown", { ...at, pointerId: 1, isPrimary: true, pointerType: "mouse" }));
  el.dispatchEvent(new w.MouseEvent("mousedown", at));
  el.focus?.({ preventScroll: true });
  el.dispatchEvent(new w.PointerEvent("pointerup", { ...at, pointerId: 1, isPrimary: true, pointerType: "mouse" }));
  el.dispatchEvent(new w.MouseEvent("mouseup", at));
  el.click();
}
export function type(el, words) {
  const w = el.ownerDocument.defaultView;
  el.focus({ preventScroll: true });
  if (el.isContentEditable) { el.ownerDocument.execCommand("insertText", false, words); return; }
  const proto = el instanceof w.HTMLTextAreaElement ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, words);
  el.dispatchEvent(new w.Event("input", { bubbles: true }));
  try { el.setSelectionRange(words.length, words.length); } catch { /* an email field keeps its caret to itself */ }
}
export const names = (doc) => [...new Set([...doc.querySelectorAll(PRESS + ", input, textarea")].filter(shown).map((e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === "string" ? `.${e.className.split(" ")[0].slice(0, 24)}` : ""}: ${nameOf(e).slice(0, 60) || e.placeholder || ""}`))];
