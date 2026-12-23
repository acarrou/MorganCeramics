import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { join, posix } from "node:path";

const root = "preview/MorganCeramics";
const files = await readdir(root, { recursive: true });
const links = new Set();
const pages = files.filter((file) => file.endsWith(".html"));
assert(
  pages.includes("index.html") &&
    pages.includes("shop/index.html") &&
    pages.includes("about/index.html"),
);
assert(pages.some((p) => p.startsWith("piece/")));
for (const page of pages) {
  const html = await readFile(join(root, page), "utf8");
  assert(html.includes("/MorganCeramics/favicon.svg?"));
  assert.doesNotMatch(html, /<form\b|Add to bag|Buy now|Order request/i);
  for (const [, url] of html.matchAll(/\b(?:href|src|srcset)="([^"]+)"/gi)) {
    if (url.startsWith("#")) continue;
    assert(
      url.startsWith("/MorganCeramics/"),
      page + " leaves the project path: " + url,
    );
    const path = url.split("?")[0];
    links.add(path.endsWith("/") ? path + "index.html" : path);
  }
}
for (const file of files.filter((f) => f.endsWith(".css"))) {
  const css = await readFile(join(root, file), "utf8");
  for (const [, url] of css.matchAll(/url\(["']?([^"')]+\.woff2)/g)) {
    links.add(posix.join("/MorganCeramics", posix.dirname(file), url));
  }
}
for (const file of files.filter((f) => f.endsWith(".js"))) {
  const script = await readFile(join(root, file), "utf8");
  assert.doesNotMatch(
    script,
    /\/api\/orders|\/buy\/|\/api\/studio|Add to bag|Request order/,
  );
}
links.add("/MorganCeramics/images/bugs-peek.webp");
for (const url of links) await access(join("preview", url));
console.log(
  "Verified",
  pages.length,
  "pages and",
  links.size,
  "internal targets",
);
