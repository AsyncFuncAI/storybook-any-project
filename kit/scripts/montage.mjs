// One picture of many: node scripts/montage.mjs out.png [--cols 4] [--w 420] a.png b.png ... (labels are the file names).
import sharp from "sharp";
import { basename } from "node:path";
export async function montage(out, files, { cols = 4, w = 420, max = 900 } = {}) {
  const cells = await Promise.all(files.map(async (f) => {
    const { data, info } = await sharp(f).resize({ width: w, height: max, fit: "inside", withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
    return { data, h: info.height, name: basename(f, ".png") };
  }));
  const layers = []; let y = 0;
  for (let i = 0; i < cells.length; i += cols) {
    const row = cells.slice(i, i + cols);
    row.forEach((c, x) => {
      layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20"><rect width="100%" height="100%" fill="#194E73"/><text x="4" y="14" font-family="Helvetica" font-size="11" fill="#fff">${c.name.replace(/[<&]/g, "")}</text></svg>`), left: x * (w + 8), top: y });
      layers.push({ input: c.data, left: x * (w + 8), top: y + 20 });
    });
    y += Math.max(...row.map((c) => c.h)) + 30;
  }
  await sharp({ create: { width: Math.min(cols, cells.length) * (w + 8), height: Math.max(y, 1), channels: 3, background: "#d8d8d4" } }).composite(layers).png().toFile(out);
}
if (process.argv[1]?.endsWith("montage.mjs")) {
  const [out, ...rest] = process.argv.slice(2);
  const o = {}; const files = [];
  for (let i = 0; i < rest.length; i++) rest[i].startsWith("--") ? (o[rest[i].slice(2)] = Number(rest[++i])) : files.push(rest[i]);
  await montage(out, files, o);
}
