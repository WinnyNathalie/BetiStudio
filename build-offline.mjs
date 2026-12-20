import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const files = [
  "index.html",
  "manifest.webmanifest",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
  "sample/landscape.jpg",
  "mascot/beti-sparkle.png",
  ...(await readdir("dist/assets")).sort().map((name) => "assets/" + name),
];
const worker = await readFile("offline-worker.js", "utf8");
const hash = createHash("sha256").update(worker).update(JSON.stringify(files));
for (const file of files) hash.update(await readFile("dist/" + file));
const config = {
  cache: "betistudio-shell-" + hash.digest("hex"),
  paths: files.map((file) => "/" + file),
};
await writeFile(
  "dist/sw.js",
  "const config = " + JSON.stringify(config) + ";\n" + worker,
);
