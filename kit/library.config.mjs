// The one file that says what this library is of. scripts/start.mjs of the skill writes a first version; correct it by hand.
export default {
  name: "Sample",                       // the product, as people say it
  scope: "",                            // when only part of the app is here, which part: "The dashboard's billing and dialogs"
  accent: "#1d5fa8", accentDark: "#8cc4ff",
  apps: [
    {
      id: "web",                        // component ids start with it: "web/components/Button.tsx#Button"
      says: "Web app",
      dir: "..",                        // the app's folder, from this one
      roots: ["src"],                   // where its components live, from the app's folder
      kind: "web",                      // "web", or "native" for React Native and Expo
      css: ["src/index.css"],           // global style sheets, in the app's own order
      aliases: { "@/": "src/" },        // the app's import aliases
      public: [],                       // folders the app serves pictures from ("public"): copied whole, so look inside first
      stand: {},                        // stand-ins, by package or by path: { "src/lib/api.ts": "mocks/api.ts" }
      dark: "class",                    // how the app goes dark: "class" (html.dark), "data-theme", "media" or "none"
    },
  ],
  // What a reader can be looking at. Each belongs to one app. width: drawn in a frame that wide.
  surfaces: { web: { app: "web", name: "Web app", says: "Web app" } },
  // The sidebar's order, and one line on each for the first page.
  sections: { Primitives: "Buttons, fields and the small parts everything else is made of." },
  // Real names, addresses and hosts in the app's own sample data: swapped as the source is read, never on disk.
  swap: [],                             // [[/Real Name/g, "Sam Rivera"]]
  never: [],                            // [/real-customer/i]: the build must not contain these
  files: 500,                           // the most files the host takes (a sharenow Site: 500)
};
