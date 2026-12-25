// Invented people, words and times every section shares. Add the app's own records here, typed with the app's own types.
export const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
/// Page load, once, so every story on a page agrees on "3 min ago".
export const NOW = Date.now();
export const ago = (min: number) => NOW - min * MIN;
export const PEOPLE = [{ name: "Sam Rivera", email: "sam@example.com" }, { name: "Ana Costa", email: "ana@example.com" }, { name: "Ben Okafor", email: "ben@example.com" }, { name: "Mia Lindqvist", email: "mia@example.com" }];
/// Words to stress a layout with.
export const LONG = {
  name: "Alexandria Montgomery-Featherstonehaugh the Third",
  title: "The complete, unabridged plan for moving the spring offsite from Lisbon to Porto without losing a single booking",
  line: "This one goes on for a while so you can see where it wraps, where it is cut short, and whether anything beside it is pushed out of the way when there is simply more to say than there is room to say it in.",
  word: "Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft",
};
