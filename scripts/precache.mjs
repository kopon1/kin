// After `next build`: list every file in out/ and inject it into out/sw.js,
// so the first visit caches the whole app (all routes + lazy chunks) for offline use.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const OUT = "out";
const SKIP = [/^apple_emoji\//, /^apple_memoji\//, /^iphone-frame\.png$/, /^icon\.png$/, /\.DS_Store$/, /^sw\.js$/, /\.map$/, /^404\//, /^_not-found\//, /^debug\//, /^promo\//, /^brand\//, /^video\//];

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else {
      const rel = relative(OUT, p).split("\\").join("/");
      if (!SKIP.some((r) => r.test(rel))) files.push(rel);
    }
  }
})(OUT);

const hash = createHash("sha256");
const urls = files.sort().map((f) => {
  hash.update(f).update(readFileSync(join(OUT, f)));
  return "/" + f.replace(/(^|\/)index\.html$/, "$1");
});
const version = "kin-" + hash.digest("hex").slice(0, 10);

const swPath = join(OUT, "sw.js");
const sw = readFileSync(swPath, "utf8")
  .replace(/const VERSION = "[^"]*";/, `const VERSION = "${version}";`)
  .replace(/const PRECACHE = \[\];/, `const PRECACHE = ${JSON.stringify(urls)};`);
if (!sw.includes(version) || sw.includes("const PRECACHE = [];")) throw new Error("precache: markers not found in sw.js");
writeFileSync(swPath, sw);
console.log(`precache: ${urls.length} files, ${version}`);
