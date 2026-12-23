import { build } from "esbuild";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { resolve, relative, join } from "node:path";
import { createRequire } from "node:module";

// Only static assets and rendered portfolio pages are published. Never copy
// a Worker build or a development checkout into the Pages artifact.
const base = "/MorganCeramics";
const dist = resolve("preview" + base);
const renderer = resolve(".sites-runtime/render-portfolio.cjs");
const shared = {
  bundle: true,
  jsx: "automatic",
  minify: true,
  logLevel: "error",
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_PORTFOLIO": '"true"',
    "process.env.NEXT_PUBLIC_BASE_PATH": JSON.stringify(base),
  },
};
await rm(dist, { force: true, recursive: true });
await mkdir(dist, { recursive: true });
const [result] = await Promise.all([
  build({
    ...shared,
    entryPoints: ["portfolio/browser.tsx"],
    outdir: dist,
    entryNames: "assets/[name]-[hash]",
    assetNames: "assets/[name]-[hash]",
    format: "esm",
    target: "es2020",
    metafile: true,
    legalComments: "linked",
    loader: { ".woff2": "file" },
    plugins: [
      {
        name: "local-fonts",
        setup(ctx) {
          ctx.onResolve({ filter: /^\/fonts\// }, (args) => ({
            path: resolve("public" + args.path),
          }));
        },
      },
    ],
  }),
  build({
    ...shared,
    entryPoints: ["portfolio/render.tsx"],
    platform: "node",
    packages: "external",
    format: "cjs",
    outfile: renderer,
    loader: { ".css": "empty" },
  }),
  cp("public/images", join(dist, "images"), { recursive: true }),
  ...["favicon.svg", "favicon.ico", "favicon-32.png", "apple-touch-icon.png"].map(
    (file) => cp(join("public", file), join(dist, file)),
  ),
  ...["dm-sans", "newsreader"].map((font) =>
    cp(
      "public/fonts/" + font + "-LICENSE.txt",
      join(dist, "assets", font + "-LICENSE.txt"),
    ),
  ),
]);
const files = Object.keys(result.metafile.outputs);
const bundle = (ext) =>
  base +
  "/" +
  relative(
    dist,
    files.find((file) => file.endsWith(ext)),
  );
const { renderPages } = createRequire(import.meta.url)(renderer);
const pages = renderPages();
for (const { path, title, markup } of pages) {
  const dir = join(dist, path);
  await mkdir(dir, { recursive: true });
  const label = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  await writeFile(
    join(dir, "index.html"),
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Morgan Ceramics — ${label}</title>
<meta name="description" content="Explore Morgan’s handmade pottery, from colorful mugs and bowls to sculptural vases.">
<link rel="icon" href="${base}/favicon.ico?v=11" sizes="16x16 32x32 48x48">
<link rel="icon" href="${base}/favicon-32.png?v=11" sizes="32x32" type="image/png">
<link rel="icon" href="${base}/favicon.svg?v=11" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="${base}/apple-touch-icon.png?v=11" sizes="180x180">
<link rel="stylesheet" href="${bundle(".css")}">
<script type="module" src="${bundle(".js")}"></script>
</head>
<body><div id="portfolio" data-path="${path}">${markup}</div></body>
</html>\n`,
  );
}
console.log(`Rendered ${pages.length} pages in ${relative(".", dist)}`);
