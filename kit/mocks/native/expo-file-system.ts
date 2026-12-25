// The phone's files, kept in memory for as long as the page is open.
const kept = new Map<string, string | Uint8Array>();
const path = (parts: unknown[]) => parts.map((p) => (typeof p === "string" ? p : ((p as { uri?: string })?.uri ?? ""))).map((s, i) => (i ? s.replace(/^\/+/, "") : s.replace(/\/+$/, ""))).join("/");
class Entry {
  uri: string;
  constructor(...parts: unknown[]) { this.uri = path(parts); }
  get name() { return this.uri.split("/").pop() ?? ""; }
  get extension() { return /\.\w+$/.exec(this.name)?.[0] ?? ""; }
  get parentDirectory() { return new Directory(this.uri.replace(/\/[^/]*$/, "")); }
}
export class File extends Entry {
  static async downloadFileAsync(_: string, to: Entry) { return new File(to, "download"); }
  get exists() { return kept.has(this.uri); }
  get size() { return this.bytesSync().length; }
  get type() { return "application/octet-stream"; }
  get modificationTime() { return Date.now(); }
  create() { if (!this.exists) kept.set(this.uri, ""); }
  write(v: string | Uint8Array) { kept.set(this.uri, v); }
  textSync() { const v = kept.get(this.uri) ?? ""; return typeof v === "string" ? v : new TextDecoder().decode(v); }
  async text() { return this.textSync(); }
  bytesSync() { const v = kept.get(this.uri) ?? ""; return typeof v === "string" ? new TextEncoder().encode(v) : v; }
  async bytes() { return this.bytesSync(); }
  async base64() { return btoa(String.fromCharCode(...this.bytesSync())); }
  base64Sync() { return btoa(String.fromCharCode(...this.bytesSync())); }
  async arrayBuffer() { return this.bytesSync().buffer; }
  delete() { kept.delete(this.uri); }
  copy(to: Entry) { kept.set(to instanceof Directory ? path([to, this.name]) : to.uri, kept.get(this.uri) ?? ""); }
  move(to: Entry) { this.copy(to); this.delete(); this.uri = to instanceof Directory ? path([to, this.name]) : to.uri; }
}
export class Directory extends Entry {
  get exists() { return true; }
  create() {} delete() { for (const k of kept.keys()) if (k.startsWith(`${this.uri}/`)) kept.delete(k); }
  list() { return [...kept.keys()].filter((k) => k.startsWith(`${this.uri}/`)).map((k) => new File(k)); }
}
export const Paths = { cache: new Directory("file:///cache"), document: new Directory("file:///documents"), availableDiskSpace: 9e10, totalDiskSpace: 2.5e11, appleSharedContainers: {} as Record<string, Directory> };
