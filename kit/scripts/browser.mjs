// A Chromium already on this machine: Playwright's own, else the newest one in its cache, else Chrome. CHROME=/path wins.
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
function found() {
  if (process.env.CHROME) return process.env.CHROME;
  try { if (existsSync(chromium.executablePath())) return undefined; } catch { /* none of its own */ }
  const at = [];
  for (const cache of [join(homedir(), "Library/Caches/ms-playwright"), join(homedir(), ".cache/ms-playwright")]) if (existsSync(cache))
    for (const d of readdirSync(cache).filter((d) => /^chromium/.test(d)).sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1])))
      for (const sub of ["chrome-headless-shell-mac-arm64/chrome-headless-shell", "chrome-headless-shell-mac-x64/chrome-headless-shell", "chrome-mac/headless_shell", "chrome-headless-shell-linux64/chrome-headless-shell", "chrome-linux/headless_shell", "chrome-linux/chrome"]) at.push(join(cache, d, sub));
  at.push("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser");
  const hit = at.find(existsSync);
  if (!hit) throw new Error("No Chromium here. Run: npx playwright-core install chromium-headless-shell");
  return hit;
}
export const launch = (o = {}) => chromium.launch({ executablePath: found(), ...o });
