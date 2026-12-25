// A plain file server: node scripts/serve.mjs [folder] [port]. No fallbacks, so a missing file is a 404 here as it would be anywhere.
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ttf": "font/ttf", ".woff2": "font/woff2", ".mp4": "video/mp4", ".m4a": "audio/mp4", ".wav": "audio/wav", ".pdf": "application/pdf", ".txt": "text/plain" };
export function serve(folder, port = 0) {
  const root = resolve(folder);
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    const file = join(root, normalize(path));
    try {
      if (!file.startsWith(root)) throw 0;
      const { size } = statSync(file);
      const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? "");
      const start = range ? Number(range[1] || 0) : 0, end = range && range[2] ? Number(range[2]) : size - 1;
      res.writeHead(range ? 206 : 200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "content-length": end - start + 1, "accept-ranges": "bytes", ...(range ? { "content-range": `bytes ${start}-${end}/${size}` } : {}) });
      if (req.method === "HEAD") return res.end();
      createReadStream(file, { start, end }).pipe(res);
    } catch { res.writeHead(404).end("not found"); }
  });
  return new Promise((done) => server.listen(port, "127.0.0.1", () => done({ server, port: server.address().port })));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { port } = await serve(process.argv[2] ?? "dist/site", Number(process.argv[3] ?? 6010));
  console.log(`http://localhost:${port}`);
}
